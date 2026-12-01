import { after, NextResponse } from "next/server";
import { isMode, linesText, toLines, validateInquiry } from "@/lib/inquiry";
import { allowRequest, clientIp } from "@/lib/rate-limit";
import { saveInquiry } from "@/lib/admin/data";

// Prima narudžbe, zahtjeve partnera i poruke.
// Slanje e-maila ide preko Resend API-ja kad su postavljeni RESEND_API_KEY i UPIT_EMAIL.
// Bez njih upit se samo ispisuje u log (razvoj).

const LABELS: Record<string, string> = {
  mode: "Vrsta obrasca",
  type: "Zahtjev",
  products: "Proizvodi",
  advice: "Treba savjet",
  org: "Ustanova ili klub",
  orgType: "Vrsta ustanove",
  name: "Ime i prezime",
  city: "Grad",
  email: "E-mail",
  phone: "Telefon",
  message: "Poruka",
  source: "Izvor",
  page: "Stranica",
};

const SUBJECTS: Record<string, string> = {
  narudzba: "Nova rezervacija",
  zahtjev: "Novi zahtjev partnera",
  kontakt: "Nova poruka s weba",
};

function clean(v: unknown, max = 2000) {
  return String(v ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .trim()
    .slice(0, max);
}

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export async function POST(req: Request) {
  // Umjereno ograničenje po IP adresi (lib/rate-limit.ts). Odgovor je neutralan.
  if (!allowRequest(clientIp(req))) {
    return NextResponse.json({ ok: false }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  // zamka za botove
  if (clean(body.website)) return NextResponse.json({ ok: true });

  const mode = clean(body.mode, 20);
  if (!isMode(mode)) return NextResponse.json({ ok: false }, { status: 400 });

  const data: Record<string, string> = {};
  for (const k of Object.keys(LABELS)) {
    if (k === "products") continue; // gradi se iz popisa stavki
    const v = clean(body[k]);
    if (v) data[k] = v;
  }
  // Narudžba: popis stavki [{ id, qty }] (17.11.2026.).
  const lines = mode === "narudzba" ? toLines(body.items) : null;
  // Ista pravila kao u obrascu (lib/inquiry.ts).
  const errors = validateInquiry(mode, { ...data, items: lines, consent: clean(body.consent, 10) });
  if (Object.keys(errors).length) {
    return NextResponse.json({ ok: false, errors: Object.keys(errors) }, { status: 422 });
  }
  // Polja koja ne pripadaju ovom načinu se ne prosljeđuju.
  const list = mode === "narudzba" ? linesText(lines ?? [], "\n") : "";
  if (mode === "narudzba") {
    if (list) data.products = list;
    if (data.advice !== "da") delete data.advice;
  } else delete data.advice;
  if (mode !== "zahtjev") {
    delete data.type;
    delete data.org;
    delete data.orgType;
  }

  // Naslov narudžbe: prva stavka i broj ostalih, npr. „PROFESSIONAL SET × 2 i još 1 stavka”.
  let what = "";
  if (mode === "narudzba") {
    const items = list.split("\n").filter(Boolean);
    if (items.length) {
      const [qty, name] = items[0].split(" × ");
      const more = items.length - 1;
      what = `${name} × ${qty}${more ? ` i još ${more} ${more === 1 ? "stavka" : more < 5 ? "stavke" : "stavki"}` : ""}`;
    } else if (data.advice) what = "treba savjet";
  }
  const subject = `${SUBJECTS[mode]}${data.type ? `: ${data.type}` : ""}${what ? `: ${what}` : ""} (${data.name})`;
  // Redoslijed u e-mailu prati LABELS (proizvodi i savjet odmah nakon vrste obrasca).
  const ordered = Object.keys(LABELS)
    .filter((k) => data[k])
    .map((k) => [k, data[k]] as const);
  const rows = ordered
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 16px 6px 0;color:#46566d;vertical-align:top">${LABELS[k]}</td><td style="padding:6px 0"><strong>${esc(v).replace(/\n/g, "<br>")}</strong></td></tr>`,
    )
    .join("");
  const html = `<div style="font-family:Arial,sans-serif;color:#052655"><h2 style="margin:0 0 16px">${esc(SUBJECTS[mode])}</h2><table>${rows}</table></div>`;
  const text = ordered
    .map(([k, v]) => (v.includes("\n") ? `${LABELS[k]}:\n${v}` : `${LABELS[k]}: ${v}`))
    .join("\n");

  // Upit ide i u panel (/admin/upiti). Bez baze ili uz grešku e-mail ide kao i prije.
  const saving = saveInquiry(mode, data);

  const key = process.env.RESEND_API_KEY;
  const to = process.env.UPIT_EMAIL;
  const from = process.env.UPIT_FROM ?? "Cooldown Adria <web@cooldownadria.com>";

  if (!key || !to) {
    if (process.env.NODE_ENV === "production") {
      console.error("[upit] RESEND_API_KEY ili UPIT_EMAIL nisu postavljeni");
      return (await saving) ? NextResponse.json({ ok: true }) : NextResponse.json({ ok: false }, { status: 500 });
    }
    console.log(`[upit] ${subject}\n${text}`);
    await saving;
    return NextResponse.json({ ok: true, dev: true });
  }

  const sending = fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: to.split(",").map((s) => s.trim()),
      subject,
      html,
      text,
      reply_to: data.email || undefined,
    }),
    signal: AbortSignal.timeout(9000),
  }).catch(() => null);
  const res = await sending;

  if (!res?.ok) {
    console.error("[upit] Resend greška", res?.status, await res?.text());
    // Spremljen upit nije izgubljen, pa kupac ne dobiva grešku i ne šalje ga dvaput.
    return (await saving) ? NextResponse.json({ ok: true }) : NextResponse.json({ ok: false }, { status: 502 });
  }
  // E-mail je otišao: kupac ne čeka bazu, zapis se dovršava nakon odgovora.
  after(() => saving);
  return NextResponse.json({ ok: true });
}
