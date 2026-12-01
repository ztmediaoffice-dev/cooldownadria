"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/admin/auth";
import { sql } from "@/lib/admin/db";
import { isId, today } from "@/lib/admin/data";
import { CHANNELS, DEALS, REASONS, ROLES, validPhone } from "@/lib/admin/shared";

export type Result = { ok: boolean; eventId?: string; error?: string };
const BAD: Result = { ok: false, error: "Nije spremljeno. Pokušaj ponovno." };
const isDate = (v: unknown): v is string =>
  typeof v === "string" && /^20\d\d-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);
const refresh = () => revalidatePath("/admin", "layout");

type Change = { type: string; stage: string; due: string | null; plus?: number; step: string; reason?: string };
const fresh = (stage: string) => stage === "novo" || stage === "poruka";

/** Ishod razgovora. Prethodno stanje se sprema, pa se zadnji korak može poništiti. */
export async function report(input: { id: string; kind: string; deal?: string; date?: string; reason?: string }): Promise<Result> {
  const user = await requireUser();
  if (!input || !isId(input.id)) return BAD;
  const date = isDate(input.date) ? input.date : null;
  const r = await sql().begin(async (tx): Promise<Result> => {
    const [c] = await tx`select stage, next_step, due::text as due, reason, round from prodaja.contacts
      where id = ${input.id} for update`;
    if (!c) return BAD;
    if (c.round === 0) return { ok: false, error: "Ne kontaktirati prije potvrde proizvođača." };
    delete c.round;
    let ch: Change | null = null;
    // Dvostruki klik ne stvara drugi zapis.
    const [last] = await tx`select id::text, type, extract(epoch from now() - at)::int as age from prodaja.events
      where contact_id = ${input.id} order by prodaja.events.id desc limit 1`;
    const kind = input.kind === "dogovoreno" ? input.deal : input.kind;
    if (last && last.type === kind && last.age < (kind === "poruka" ? 600 : kind === "pokusaj" ? 60 : 5))
      return { ok: true, eventId: last.id };
    if (input.kind === "poruka") {
      if (fresh(c.stage)) ch = { type: "poruka", stage: "poruka", due: null, plus: 3, step: "Čekaš odgovor na poruku" };
      else if (c.stage === "odbio" || c.stage === "prikaz") ch = { type: "poruka", stage: c.stage, due: c.due, step: c.next_step, reason: c.reason };
      else ch = { type: "poruka", stage: c.stage, due: null, plus: 3, step: c.next_step };
    }
    if (input.kind === "pokusaj" && c.stage !== "odbio") ch = { type: "pokusaj", stage: c.stage, due: null, plus: 2, step: c.next_step };
    if (input.kind === "kasnije" && date)
      ch = { type: "kasnije", stage: fresh(c.stage) || c.stage === "odbio" ? "kontaktiran" : c.stage, due: date, step: "Javiti se ponovno" };
    if (input.kind === "prikaz_odrzan")
      ch = { type: "prikaz_odrzan", stage: "prikaz_odrzan", due: null, plus: 3, step: "Pitati što misli nakon prikaza" };
    if (input.kind === "odbio" && REASONS.includes(input.reason ?? ""))
      ch = { type: "odbio", stage: "odbio", due: null, step: "", reason: input.reason };
    const deal = DEALS.find((d) => d.id === input.deal);
    if (input.kind === "dogovoreno" && deal && date) {
      let type = deal.id;
      if (type === "narudzba") {
        const past = await tx`select 1 from prodaja.events where contact_id = ${input.id} and type = 'narudzba' limit 1`;
        if (past.length) type = "ponovljena";
      }
      ch = { type, stage: type, due: date, step: deal.step };
    }
    if (!ch) return BAD;
    await tx`update prodaja.contacts set stage = ${ch.stage}, next_step = ${ch.step}, reason = ${ch.reason ?? ""},
      due = ${ch.plus ? tx`${today()} + ${ch.plus}::int` : tx`${ch.due}::date`}, updated_at = now() where id = ${input.id}`;
    const [e] = await tx`insert into prodaja.events (contact_id, user_id, type, prev)
      values (${input.id}, ${user.id}, ${ch.type}, ${tx.json(JSON.parse(JSON.stringify(c)))}) returning id::text`;
    return { ok: true, eventId: e.id };
  });
  if (r.ok) refresh();
  return r;
}

export async function undo(eventId: string): Promise<Result> {
  await requireUser();
  if (!/^\d{1,18}$/.test(String(eventId))) return BAD;
  const ok = await sql().begin(async (tx) => {
    await tx`select 1 from prodaja.contacts where id = (select contact_id from prodaja.events where id = ${eventId}) for update`;
    const [e] = await tx`select id, contact_id, prev from prodaja.events e where id = ${eventId} and prev is not null
      and not exists (select 1 from prodaja.events n where n.contact_id = e.contact_id and n.id > e.id)`;
    if (!e) return false;
    const p = e.prev as { stage: string; next_step: string; due: string | null; reason: string };
    await tx`update prodaja.contacts set stage = ${p.stage}, next_step = ${p.next_step}, due = ${p.due}::date,
      reason = ${p.reason}, updated_at = now() where id = ${e.contact_id}`;
    await tx`delete from prodaja.events where id = ${e.id}`;
    return true;
  });
  if (!ok) return BAD;
  refresh();
  return { ok: true };
}

export async function savePhone(id: string, phone: string, quiet = false): Promise<Result> {
  await requireUser();
  const p = String(phone).trim().slice(0, 40);
  if (!isId(id) || !validPhone(p)) return { ok: false, error: "Upiši jedan ispravan broj." };
  await sql()`update prodaja.contacts set phone = ${p}, updated_at = now() where id = ${id}`;
  // Na listi za unos brojeva osvježavanje bi prekidalo tipkanje.
  if (!quiet) refresh();
  return { ok: true };
}

export async function saveMessage(id: string, text: string): Promise<Result> {
  await requireUser();
  const t = String(text).trim().slice(0, 1500);
  if (!isId(id) || !t) return BAD;
  await sql()`update prodaja.contacts set message = ${t}, updated_at = now() where id = ${id}`;
  refresh();
  return { ok: true };
}

/** Slika stiže već smanjena na 256 × 256; prihvaća se samo mali JPEG. */
export async function savePhoto(id: string, dataUrl: string): Promise<Result> {
  await requireUser();
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl).slice(0, 140_000));
  const buf = m ? Buffer.from(m[1], "base64") : null;
  if (!isId(id) || !buf || buf.length > 100_000 || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff)
    return { ok: false, error: "Slika nije spremljena. Pokušaj s drugom." };
  await sql()`update prodaja.contacts set photo = ${buf}, photo_v = photo_v + 1, photo_credit = '', updated_at = now() where id = ${id}`;
  refresh();
  return { ok: true };
}
export async function deletePhoto(f: FormData) {
  await requireUser();
  const id = String(f.get("id") ?? "");
  if (isId(id)) await sql()`update prodaja.contacts set photo = null, photo_v = 0, photo_credit = '' where id = ${id}`;
  refresh();
}

const pick = (v: string, list: string[], or: string) => (list.includes(v) ? v : or);

export async function saveContact(_: { error?: string; saved?: boolean }, f: FormData) {
  await requireUser();
  const s = (k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);
  const name = s("name", 120);
  if (!name) return { error: "Upiši ime." };
  if (s("phone", 40) && !validPhone(s("phone", 40))) return { error: "Upiši jedan ispravan broj telefona." };
  const id = s("id");
  const round = Number(s("round"));
  const v = {
    name,
    phone: s("phone", 40),
    email: s("email", 120),
    org: s("org"),
    city: s("city", 80),
    channel: pick(s("channel"), CHANNELS, "Za razjasniti"),
    about: s("about", 500),
    via: s("via"),
    role: pick(s("role"), ROLES, ""),
    tone: s("tone") === "vi" ? "vi" : "ti",
    round: Number.isInteger(round) && round >= 0 && round <= 5 ? round : 3,
    note: s("note", 2000),
    message: s("message", 1500),
    greet: s("greet", 80),
  };
  const db = sql();
  if (id) {
    if (!isId(id)) return { error: "Kontakt nije pronađen." };
    await db`update prodaja.contacts set ${db(v)}, updated_at = now() where id = ${id}`;
    refresh();
    return { saved: true };
  }
  const [c] = await db`insert into prodaja.contacts ${db(v)} returning id`;
  refresh();
  redirect(`/admin/kontakti/${c.id}`);
}

export async function deleteContact(f: FormData) {
  await requireUser();
  const id = String(f.get("id") ?? "");
  if (isId(id)) await sql()`delete from prodaja.contacts where id = ${id}`;
  refresh();
  redirect("/admin");
}

export async function setInquiryDone(id: string, done: boolean): Promise<Result> {
  await requireUser();
  if (!isId(id)) return BAD;
  await sql()`update prodaja.inquiries set done_at = ${done ? sql()`now()` : null} where id = ${id}`;
  refresh();
  return { ok: true };
}

/** Upit s weba postaje kontakt, s rokom danas. */
export async function inquiryToContact(f: FormData) {
  await requireUser();
  const id = String(f.get("id") ?? "");
  if (!isId(id)) return;
  const contactId = await sql().begin(async (tx) => {
    const [q] = await tx`select mode, data, contact_id from prodaja.inquiries where id = ${id} for update`;
    if (!q) return null;
    if (q.contact_id) return q.contact_id as string;
    const d = q.data as Record<string, string>;
    const about = [d.type, d.products?.replace(/\n/g, ", "), d.message].filter(Boolean).join(". ").slice(0, 500);
    const stage = q.mode === "narudzba" ? "rezervacija" : "kontaktiran";
    const step = q.mode === "narudzba" ? "Potvrditi rezervaciju" : "Odgovoriti na upit s weba";
    const [c] = await tx`insert into prodaja.contacts (name, phone, email, org, city, about, tone, stage, next_step, due)
      values (${d.name ?? "Upit s weba"}, ${d.phone ?? ""}, ${d.email ?? ""}, ${d.org ?? ""}, ${d.city ?? ""}, ${about},
      'vi', ${stage}, ${step}, ${today()}) returning id`;
    if (q.mode === "narudzba") await tx`insert into prodaja.events (contact_id, type) values (${c.id}, 'rezervacija')`;
    await tx`update prodaja.inquiries set contact_id = ${c.id} where id = ${id}`;
    return c.id as string;
  });
  refresh();
  if (contactId) redirect(`/admin/kontakti/${contactId}`);
}
