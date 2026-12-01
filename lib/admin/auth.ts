import "server-only";
import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { dbConfigured, sql } from "./db";

const PROD = process.env.NODE_ENV === "production";
const SESSION = "cda_s";
const DEVICE = "cda_d";
const CHALLENGE = "cda_c";
const DAY = 24 * 60 * 60;
export const MIN_PASSWORD = 12;

export type User = { id: string; email: string; name: string };

export const sha = (v: string) => createHash("sha256").update(v).digest("hex");
export const newToken = () => randomBytes(32).toString("base64url");
export const newCode = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

const N = 2 ** 15;
const derive = (pw: string, salt: Buffer) =>
  new Promise<Buffer>((ok, no) =>
    scrypt(pw.normalize("NFKC"), salt, 64, { N, r: 8, p: 1, maxmem: 128 * N * 8 * 2 }, (e, k) => (e ? no(e) : ok(k))),
  );
export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("base64")}$${(await derive(pw, salt)).toString("base64")}`;
}
/** I bez korisnika računa jednako dugo, da se po vremenu ne vidi postoji li račun. */
export async function checkPassword(pw: string, stored: string | null | undefined) {
  const [, s, h] = (stored ?? "").split("$");
  const key = await derive(pw, s ? Buffer.from(s, "base64") : Buffer.alloc(16));
  if (!h) return false;
  const want = Buffer.from(h, "base64");
  return want.length === key.length && timingSafeEqual(want, key);
}

/** Bilježi pokušaj i vraća true dok je unutar granice. */
export async function allow(key: string, max: number, minutes: number) {
  const db = sql();
  const k = sha(key);
  await db`insert into prodaja.attempts (key) values (${k})`;
  const [r] = await db`select count(*)::int as n from prodaja.attempts
    where key = ${k} and at > now() - make_interval(mins => ${minutes}::int)`;
  return r.n <= max;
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
    values (${sha(t)}, ${userId}, now() + interval '30 days')`;
  jar.set(SESSION, t, opts(30 * DAY));
  jar.delete({ name: CHALLENGE, path: "/admin" });
}
export async function trustDevice(userId: string) {
  const t = newToken();
  await sql()`insert into prodaja.devices (token_hash, user_id, expires_at)
    values (${sha(t)}, ${userId}, now() + interval '90 days')`;
  (await cookies()).set(DEVICE, t, opts(90 * DAY));
}
export async function isTrusted(userId: string) {
  const t = (await cookies()).get(DEVICE)?.value;
  if (!t) return false;
  const r = await sql()`select 1 from prodaja.devices
    where token_hash = ${sha(t)} and user_id = ${userId} and expires_at > now()`;
  return r.length > 0;
}
export async function setChallenge(id: string) {
  (await cookies()).set(CHALLENGE, id, opts(10 * 60));
}
export async function getChallenge() {
  const id = (await cookies()).get(CHALLENGE)?.value ?? "";
  return /^[0-9a-f-]{36}$/.test(id) ? id : null;
}
export async function endSession() {
  const jar = await cookies();
  const t = jar.get(SESSION)?.value;
  if (t) await sql()`delete from prodaja.sessions where token_hash = ${sha(t)}`;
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
