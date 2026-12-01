// Održavanje prodajnog panela. DATABASE_URL čita iz .env.local i nikad ga ne ispisuje.
//   node scripts/panel.mjs baza                        kreira ili dopunjuje tablice
//   node scripts/panel.mjs uvoz <kontakti.json>        uvozi kontakte (samo u praznu tablicu)
//   node scripts/panel.mjs poruke <poruke.json>       upisuje pripremljene WhatsApp poruke (samo prazne)
//   node scripts/panel.mjs korisnik <e-mail> [ime]     dodaje korisnika i ispisuje poveznicu za lozinku (24 h)
import { createHash, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import postgres from "postgres";

try {
  process.loadEnvFile(new URL("../.env.local", import.meta.url));
} catch {}
const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL nije u .env.local");
  process.exit(1);
}
const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
const sql = postgres(url, { prepare: false, max: 1, ssl: local ? false : "require", onnotice: () => {} });
const [cmd, a, b] = process.argv.slice(2);
try {
  if (cmd === "baza") {
    for (const f of ["001-prodaja.sql", "002-poruke.sql", "003-slike.sql"])
      await sql.unsafe(readFileSync(new URL(`../db/${f}`, import.meta.url), "utf8")).simple();
    console.log("Tablice su spremne.");
  } else if (cmd === "uvoz") {
    const rows = JSON.parse(readFileSync(a, "utf8"));
    const [{ n }] = await sql`select count(*)::int as n from prodaja.contacts`;
    if (n) throw new Error(`Uvoz prekinut: u bazi već ima kontakata (${n}).`);
    await sql.begin(async (tx) => {
      for (const r of rows) await tx`insert into prodaja.contacts ${tx(r)}`;
    });
    console.log(`Uvezeno: ${rows.length}`);
  } else if (cmd === "poruke") {
    // Upisuje samo prazne poruke, pa ne gazi ono što je promijenjeno u panelu.
    let n = 0;
    const missing = [];
    await sql.begin(async (tx) => {
      for (const [name, [tone, greet, message]] of Object.entries(JSON.parse(readFileSync(a, "utf8")))) {
        const r = await tx`update prodaja.contacts set tone = ${tone}, greet = ${greet}, message = ${message}
          where name = ${name} and message = '' returning id`;
        n += r.length;
        if (!r.length) missing.push(name);
      }
    });
    console.log(`Upisano poruka: ${n}`, missing.length ? `preskočeno: ${missing.join(", ")}` : "");
  } else if (cmd === "slika") {
    const buf = readFileSync(b);
    if (buf[0] !== 0xff || buf.length > 100_000) throw new Error("Treba JPEG do 100 KB.");
    const r = await sql`update prodaja.contacts set photo = ${buf}, photo_v = photo_v + 1, photo_credit = ${process.argv[5] ?? ""}
      where name = ${a} and photo is null returning id`;
    console.log(`Slika: ${a}`, r.length ? "upisana" : "preskočena");
  } else if (cmd === "korisnik" && a?.includes("@")) {
    const email = a.trim().toLowerCase();
    const [u] = await sql`insert into prodaja.users (email, name) values (${email}, ${b ?? ""})
      on conflict (email) do update set active = true returning id`;
    const t = randomBytes(32).toString("base64url");
    await sql`insert into prodaja.tokens (token_hash, user_id, expires_at)
      values (${createHash("sha256").update(t).digest("hex")}, ${u.id}, now() + interval '24 hours')`;
    console.log(`Poveznica za lozinku (24 h): ${local ? "http://localhost:3301" : "https://cooldownadria.com"}/admin/lozinka#${t}`);
  } else console.log("Naredbe: baza | uvoz <json> | poruke <json> | korisnik <e-mail> [ime]");
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
