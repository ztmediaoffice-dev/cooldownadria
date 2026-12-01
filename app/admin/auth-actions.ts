"use server";

import { redirect } from "next/navigation";
import {
  MIN_PASSWORD, allow, checkPassword, endSession, getChallenge, hashPassword, ip, isTrusted, newCode, newToken,
  setChallenge, sha, startSession, trustDevice,
} from "@/lib/admin/auth";
import { dbConfigured, sql } from "@/lib/admin/db";
import { sendMail } from "@/lib/admin/mail";
import { SITE } from "@/lib/site";

export type FormState = { error?: string; info?: string; step?: "code" };
const str = (f: FormData, k: string, max = 300) => String(f.get(k) ?? "").slice(0, max);
const TOO_MANY = "Previše pokušaja. Pokušaj ponovno za 15 minuta.";

export async function login(_: FormState, f: FormData): Promise<FormState> {
  if (!dbConfigured()) return { error: "Panel još nije povezan s bazom." };
  const email = str(f, "email").trim().toLowerCase();
  const pw = str(f, "password");
  const okIp = await allow(`login-ip:${await ip()}`, 20, 15);
  const okMail = await allow(`login:${email}`, 6, 15);
  if (!okIp || !okMail) return { error: TOO_MANY };
  const db = sql();
  const [u] = await db`select id, password_hash from prodaja.users where email = ${email} and active`;
  if (!(await checkPassword(pw, u?.password_hash)) || !u) return { error: "E-mail ili lozinka nisu ispravni." };
  if (await isTrusted(u.id)) {
    await startSession(u.id);
    redirect("/admin");
  }
  const code = newCode();
  await db`delete from prodaja.challenges where user_id = ${u.id}`;
  const [c] = await db`insert into prodaja.challenges (user_id, code_hash, expires_at)
    values (${u.id}, ${sha(u.id + code)}, now() + interval '10 minutes') returning id`;
  const sent = await sendMail(
    email,
    `${code} je tvoj kod za prijavu`,
    `Kod za prijavu na Cooldown Adria panel: ${code}\n\nVrijedi 10 minuta. Ako se nisi prijavljivao, promijeni lozinku.`,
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
  if (!c) return { error: "Kod je istekao. Prijavi se ponovno." };
  if (sha(c.user_id + code) !== c.code_hash) return { step: "code", error: "Kod nije ispravan." };
  const used = await db`delete from prodaja.challenges where id = ${c.id} returning id`;
  if (!used.length) return { error: "Kod je već iskorišten. Prijavi se ponovno." };
  if (f.get("trust") === "da") await trustDevice(c.user_id);
  await startSession(c.user_id);
  redirect("/admin");
}

export async function forgot(_: FormState, f: FormData): Promise<FormState> {
  if (!dbConfigured()) return { error: "Panel još nije povezan s bazom." };
  const email = str(f, "email").trim().toLowerCase();
  const okIp = await allow(`forgot-ip:${await ip()}`, 10, 60);
  const okMail = await allow(`forgot:${email}`, 3, 60);
  const info = "Ako račun postoji, poslali smo poveznicu na e-mail.";
  if (!okIp || !okMail) return { info };
  const db = sql();
  const [u] = await db`select id from prodaja.users where email = ${email} and active`;
  if (u) {
    const t = newToken();
    await db`insert into prodaja.tokens (token_hash, user_id, expires_at)
      values (${sha(t)}, ${u.id}, now() + interval '30 minutes')`;
    await sendMail(
      email,
      "Nova lozinka za Cooldown Adria panel",
      `Novu lozinku postavi ovdje (vrijedi 30 minuta):\n${SITE.url}/admin/lozinka#${t}\n\nAko ovo nisi tražio, zanemari poruku.`,
    );
  }
  return { info };
}

export async function setPassword(_: FormState, f: FormData): Promise<FormState> {
  if (!dbConfigured()) return { error: "Panel još nije povezan s bazom." };
  if (!(await allow(`setpw-ip:${await ip()}`, 20, 60))) return { error: TOO_MANY };
  const pw = str(f, "password");
  if (pw.length < MIN_PASSWORD) return { error: `Lozinka mora imati najmanje ${MIN_PASSWORD} znakova.` };
  if (pw !== str(f, "password2")) return { error: "Lozinke nisu iste." };
  const db = sql();
  const hash = await hashPassword(pw);
  const ok = await db.begin(async (tx) => {
    const [t] = await tx`update prodaja.tokens set used_at = now()
      where token_hash = ${sha(str(f, "token"))} and used_at is null and expires_at > now() returning user_id`;
    if (!t) return false;
    await tx`update prodaja.users set password_hash = ${hash} where id = ${t.user_id}`;
    await tx`delete from prodaja.sessions where user_id = ${t.user_id}`;
    await tx`delete from prodaja.devices where user_id = ${t.user_id}`;
    await tx`update prodaja.tokens set used_at = now() where user_id = ${t.user_id} and used_at is null`;
    return true;
  });
  if (!ok) return { error: "Poveznica je istekla ili je već iskorištena." };
  redirect("/admin/prijava?nova=1");
}

export async function logout() {
  if (dbConfigured()) await endSession();
  redirect("/admin/prijava");
}
