import "server-only";
import { createHash, randomBytes, randomInt } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { dbConfigured, sql } from "./db";

// Prijava bez lozinke (odluka korisnika, 01.12.2026.): kod na e-mail, zatim trajna prijava.
// Pristup imaju samo aktivni redovi u prodaja.users.
const PROD = process.env.NODE_ENV === "production";
const SESSION = "cda_s";
const CHALLENGE = "cda_c";
const FOREVER = 400 * 24 * 60 * 60; // najduže što preglednik prihvaća; produžuje se pri posjeti (proxy.ts)

export type User = { id: string; email: string; name: string };

export const sha = (v: string) => createHash("sha256").update(v).digest("hex");
const newToken = () => randomBytes(32).toString("base64url");
export const newCode = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

/** Bilježi pokušaj i vraća true dok je unutar granice. */
export async function allow(key: string, max: number, minutes: number) {
  const db = sql();
  const k = sha(key);
  const [{ id }] = await db`insert into prodaja.attempts (key) values (${k}) returning ctid::text as id`;
  const [r] = await db`select count(*)::int as n from prodaja.attempts
    where key = ${k} and at > now() - make_interval(mins => ${minutes}::int)`;
  if (r.n <= max) return true;
  // Odbijeni pokušaj se ne pamti, pa blokada istječe i ako netko nastavi pokušavati.
  await db`delete from prodaja.attempts where ctid = ${id}::tid and key = ${k}`;
  return false;
}
export async function ip() {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "nepoznato";
}

const opts = (maxAge: number) =>
  ({ httpOnly: true, secure: PROD, sameSite: "lax", path: "/admin", maxAge }) as const;

export async function startSession(userId: string) {
  const jar = await cookies();
  const t = newToken();
  await sql()`insert into prodaja.sessions (token_hash, user_id, expires_at)
    values (${sha(t)}, ${userId}, now() + interval '20 years')`;
  jar.set(SESSION, t, opts(FOREVER));
  jar.delete({ name: CHALLENGE, path: "/admin" });
}
export async function setChallenge(id: string) {
  (await cookies()).set(CHALLENGE, id, opts(15 * 60));
}
export async function getChallenge() {
  const id = (await cookies()).get(CHALLENGE)?.value ?? "";
  return /^[0-9a-f-]{36}$/.test(id) ? id : null;
}
export async function endSession(everywhere = false) {
  const u = everywhere ? await currentUser() : null;
  const jar = await cookies();
  const t = jar.get(SESSION)?.value;
  if (u) await sql()`delete from prodaja.sessions where user_id = ${u.id}`;
  else if (t) await sql()`delete from prodaja.sessions where token_hash = ${sha(t)}`;
  jar.delete({ name: SESSION, path: "/admin" });
}

export const currentUser = cache(async (): Promise<User | null> => {
  if (!dbConfigured()) return null;
  const t = (await cookies()).get(SESSION)?.value;
  if (!t) return null;
  const [u] = await sql()<User[]>`select u.id, u.email, u.name from prodaja.sessions s
    join prodaja.users u on u.id = s.user_id
    where s.token_hash = ${sha(t)} and s.expires_at > now() and u.active`;
  return u ?? null;
});
/** Poziva se u svakoj stranici i svakoj akciji panela. */
export async function requireUser(): Promise<User> {
  const u = await currentUser();
  if (!u) redirect("/admin/prijava");
  return u;
}
