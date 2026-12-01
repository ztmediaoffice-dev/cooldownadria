import "server-only";
import postgres from "postgres";

// Veza na bazu prodajnog panela (Supabase Postgres, transaction pooler, port 6543).
// prepare: false jer pooler ne podržava pripremljene upite.
const g = globalThis as unknown as { __prodaja?: postgres.Sql };

export const dbConfigured = () => Boolean(process.env.DATABASE_URL);

export function sql(): postgres.Sql {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL nije postavljen");
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
  g.__prodaja ??= postgres(url, {
    prepare: false,
    max: local ? 1 : 3,
    idle_timeout: 20,
    connect_timeout: 5,
    ssl: local ? false : "require",
    onnotice: () => {},
  });
  return g.__prodaja;
}
