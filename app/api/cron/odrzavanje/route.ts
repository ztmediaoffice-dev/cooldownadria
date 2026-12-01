import { dbConfigured, sql } from "@/lib/admin/db";

// Jednom dnevno (vercel.json): drži Supabase budnim, briše istekle zapise i jednom tjedno sprema kopiju podataka.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response(null, { status: 401 });
  if (!dbConfigured()) return Response.json({ ok: true, db: false });
  const db = sql();
  await db`delete from prodaja.attempts where at < now() - interval '2 days'`;
  await db`delete from prodaja.challenges where expires_at < now()`;
  await db`delete from prodaja.sessions where expires_at < now()`;
  await db`delete from prodaja.devices where expires_at < now()`;
  await db`delete from prodaja.tokens where expires_at < now() - interval '7 days'`;
  await db`insert into prodaja.snapshots (data)
    select jsonb_build_object(
      'contacts', (select coalesce(jsonb_agg(to_jsonb(c) - 'photo'), '[]') from prodaja.contacts c),
      'events', (select coalesce(jsonb_agg(e), '[]') from prodaja.events e),
      'inquiries', (select coalesce(jsonb_agg(i), '[]') from prodaja.inquiries i))
    where not exists (select 1 from prodaja.snapshots where at > now() - interval '6 days 12 hours')`;
  await db`delete from prodaja.snapshots where at < now() - interval '60 days'`;
  return Response.json({ ok: true });
}
