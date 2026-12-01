import { currentUser } from "@/lib/admin/auth";
import { allContacts, inquiries } from "@/lib/admin/data";
import { MODES, ROUNDS, STAGES } from "@/lib/admin/shared";

// CSV s točka-zarezom i BOM-om: hrvatski Excel ga otvara izravno.
// Vrijednost koja počinje znakom formule dobiva apostrof, da je Excel ne izvrši (podaci stižu i s javnog obrasca).
const cell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s) && !/^\+\d[\d\s()/-]*$/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
};
const csv = (rows: unknown[][]) => "﻿" + rows.map((r) => r.map(cell).join(";")).join("\r\n");

export async function GET(req: Request) {
  if (!(await currentUser())) return new Response(null, { status: 401 });
  const what = new URL(req.url).searchParams.get("sto") === "upiti" ? "upiti" : "kontakti";
  let body: string;
  if (what === "kontakti") {
    const rows = await allContacts();
    body = csv([
      ["Ime", "Telefon", "E-mail", "Tvrtka / klub", "Grad", "Kanal", "Područje", "Opis", "Preko koga", "Uloga", "Krug", "Stanje", "Sljedeći korak", "Rok", "Razlog", "Bilješka"],
      ...rows.map((c) => [c.name, c.phone, c.email, c.org, c.city, c.channel, c.area, c.about, c.via, c.role, ROUNDS[c.round], STAGES[c.stage], c.next_step, c.due, c.reason, c.note]),
    ]);
  } else {
    const rows = await inquiries();
    body = csv([
      ["Primljeno", "Vrsta", "Ime", "Telefon", "E-mail", "Grad", "Ustanova", "Proizvodi", "Poruka", "Riješeno"],
      ...rows.map((q) => [q.created.slice(0, 16), MODES[q.mode], q.data.name, q.data.phone, q.data.email, q.data.city, q.data.org, q.data.products, q.data.message, q.done ? "da" : "ne"]),
    ]);
  }
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="cooldown-adria-${what}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
