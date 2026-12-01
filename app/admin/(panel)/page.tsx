import Link from "next/link";
import { ContactCard } from "@/components/admin/ContactCard";
import { requireUser } from "@/lib/admin/auth";
import { goals, openInquiries, todayList } from "@/lib/admin/data";
import { hrDate } from "@/lib/admin/shared";

export default async function Page() {
  await requireUser();
  const { rows, dueCount, next } = await todayList();
  const [g, open] = [await goals(), await openInquiries()];
  const more = dueCount - rows.filter((r) => r.overdue).length;
  return (
    <>
      <h1 className="adm-h1">Danas</h1>
      <p className="adm-goal">
        Kontaktirano <b>{g.kontakti}</b> od 30, pokazano <b>{g.prikazi}</b> od 10, naručilo <b>{g.narudzbe}</b> od 5
      </p>
      {open > 0 ? (
        <Link href="/admin/upiti" className="adm-alert">
          {open === 1 ? "1 novi upit s weba" : `Novi upiti s weba: ${open}`}
          <span aria-hidden="true">›</span>
        </Link>
      ) : null}
      {rows.length === 0 ? <p className="adm-empty">Za danas nema ništa.</p> : null}
      <div className="adm-cards">
        {rows.map((c) => (
          <ContactCard key={c.id} c={c} />
        ))}
      </div>
      {more > 0 ? <p className="adm-muted">Još dogovorenih za danas: {more}. Pojavit će se kad riješiš ove.</p> : null}
      {next.length ? (
        <section className="adm-next">
          <h2 className="adm-h2">Sljedećih 7 dana</h2>
          <ul className="adm-list">
            {next.map((n) => (
              <li key={n.id}>
                <Link href={`/admin/kontakti/${n.id}`}>
                  <span>
                    <b>{n.name}</b>
                    <small>{n.next_step}</small>
                  </span>
                  <span className="adm-date">{hrDate(n.due)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
