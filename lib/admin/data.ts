import "server-only";
import { sql } from "./db";
import type { Contact, Inquiry } from "./shared";

export type Goals = { kontakti: number; prikazi: number; narudzbe: number };
export type Event = { id: string; type: string; at: string };

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const isId = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

const cols = () => sql()`id, name, phone, email, org, city, channel, area, about, via, role, tone, round, stage,
  next_step, due::text as due, reason, note, message, greet, sort, photo_v, photo_credit`;
export const today = () => sql()`(now() at time zone 'Europe/Zagreb')::date`;

export async function todayIso() {
  const [r] = await sql()`select ${today()}::text as d`;
  return r.d as string;
}

export async function goals(): Promise<Goals> {
  const [r] = await sql()`select
    count(distinct contact_id) filter (where type not in ('pokusaj', 'poruka'))::int as kontakti,
    count(distinct contact_id) filter (where type = 'prikaz_odrzan')::int as prikazi,
    count(distinct contact_id) filter (where type = 'narudzba')::int as narudzbe
    from prodaja.events`;
  return r as unknown as Goals;
}

export async function allContacts() {
  return [...(await sql()<Contact[]>`select ${cols()} from prodaja.contacts order by name`)];
}
export async function getContact(id: string) {
  if (!isId(id)) return null;
  const db = sql();
  const [c] = await db<Contact[]>`select ${cols()} from prodaja.contacts where id = ${id}`;
  if (!c) return null;
  const events = await db<Event[]>`select id::text, type, (at at time zone 'Europe/Zagreb')::date::text as at
    from prodaja.events where contact_id = ${id} order by prodaja.events.id desc limit 20`;
  return { contact: c, events: [...events] };
}

export async function openInquiries() {
  const [r] = await sql()`select count(*)::int as n from prodaja.inquiries where done_at is null`;
  return r.n as number;
}
export async function inquiries() {
  return [
    ...(await sql()<Inquiry[]>`select id, mode, data, (created_at at time zone 'Europe/Zagreb')::text as created,
      done_at is not null as done, contact_id from prodaja.inquiries
      order by (done_at is not null), created_at desc limit 200`),
  ];
}

/** Upit s weba. Poziva ga /api/upit; nikad ne baca, jer e-mail mora proći i kad baza ne radi. */
export async function saveInquiry(mode: string, data: Record<string, string>): Promise<boolean> {
  try {
    const db = sql();
    const q = db`insert into prodaja.inquiries (mode, data) values (${mode}, ${db.json(data)})`;
    const done = q.then(() => true, () => false);
    return await Promise.race([done, new Promise<boolean>((r) => setTimeout(() => r(false), 4000))]);
  } catch {
    return false;
  }
}
