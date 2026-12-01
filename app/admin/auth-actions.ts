"use server";

import { redirect } from "next/navigation";
import { allow, endSession, getChallenge, ip, newCode, setChallenge, sha, startSession } from "@/lib/admin/auth";
import { dbConfigured, sql } from "@/lib/admin/db";
import { sendMail } from "@/lib/admin/mail";

export type FormState = { error?: string; step?: "code" };
const str = (f: FormData, k: string, max = 300) => String(f.get(k) ?? "").slice(0, max);
const TOO_MANY = "Previše pokušaja. Pokušaj ponovno kasnije.";

export async function sendCode(_: FormState, f: FormData): Promise<FormState> {
  if (!dbConfigured()) return { error: "Panel još nije povezan s bazom." };
  const email = str(f, "email").trim().toLowerCase();
  if (!(await allow(`login-ip:${await ip()}`, 15, 15))) return { error: TOO_MANY };
  const db = sql();
  const [u] = await db`select id from prodaja.users where email = ${email} and active`;
  if (!u) return { error: "Ovaj e-mail nema pristup." };
  // Kod je jedina provjera, pa je ukupan broj kodova po računu ograničen.
  if (!(await allow(`code15:${u.id}`, 5, 15)) || !(await allow(`code24:${u.id}`, 30, 24 * 60))) return { error: TOO_MANY };
  const code = newCode();
  const [c] = await db`insert into prodaja.challenges (user_id, code_hash, expires_at)
    values (${u.id}, ${sha(u.id + code)}, now() + interval '15 minutes') returning id`;
  const sent = await sendMail(
    email,
    `${code} je tvoj kod za prijavu`,
    `Kod za prijavu na Cooldown Adria panel: ${code}\n\nVrijedi 15 minuta. Na ovom uređaju ostaješ trajno prijavljen.\nAko se nisi prijavljivao, zanemari poruku i nikome ne šalji kod.`,
  );
  if (!sent) return { error: "Kod nije poslan. Pokušaj ponovno." };
  await setChallenge(c.id);
  return { step: "code" };
}

export async function verifyCode(_: FormState, f: FormData): Promise<FormState> {
  if (!dbConfigured()) return { error: "Panel još nije povezan s bazom." };
  if (!(await allow(`code-ip:${await ip()}`, 30, 15))) return { step: "code", error: TOO_MANY };
  const id = await getChallenge();
  const code = str(f, "code").replace(/\D/g, "");
  const db = sql();
  // Pokušaj se troši prije usporedbe, u istom upitu, pa usporedni zahtjevi ne zaobilaze granicu.
  const [c] = id
    ? await db`update prodaja.challenges set tries = tries + 1
        where id = ${id} and tries < 5 and expires_at > now() returning id, user_id, code_hash`
    : [];
  if (!c) return { error: "Kod je istekao. Zatraži novi." };
  if (sha(c.user_id + code) !== c.code_hash) return { step: "code", error: "Kod nije ispravan." };
  const used = await db`delete from prodaja.challenges where id = ${c.id} returning id`;
  if (!used.length) return { error: "Kod je već iskorišten. Zatraži novi." };
  await db`delete from prodaja.challenges where user_id = ${c.user_id}`;
  await startSession(c.user_id);
  redirect("/admin");
}

export async function logout() {
  if (dbConfigured()) await endSession();
  redirect("/admin/prijava");
}
/** Izgubljen mobitel: odjavljuje račun na svim uređajima. */
export async function logoutAll() {
  if (dbConfigured()) await endSession(true);
  redirect("/admin/prijava");
}
