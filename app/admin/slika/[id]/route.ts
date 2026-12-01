import { currentUser } from "@/lib/admin/auth";
import { isId } from "@/lib/admin/data";
import { sql } from "@/lib/admin/db";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await currentUser())) return new Response(null, { status: 401 });
  const { id } = await params;
  if (!isId(id)) return new Response(null, { status: 404 });
  const [r] = await sql()`select photo from prodaja.contacts where id = ${id} and photo is not null`;
  if (!r) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(r.photo), {
    headers: { "Content-Type": "image/jpeg", "X-Content-Type-Options": "nosniff" },
  });
}
