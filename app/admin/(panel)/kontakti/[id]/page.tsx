import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteContact } from "@/app/admin/actions";
import { ContactCard } from "@/components/admin/ContactCard";
import { ContactForm } from "@/components/admin/ContactForm";
import { requireUser } from "@/lib/admin/auth";
import { getContact } from "@/lib/admin/data";
import { EVENTS, hrDate, TALK } from "@/lib/admin/shared";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const d = await getContact((await params).id);
  if (!d) notFound();
  const { contact, events } = d;
  return (
    <>
      <Link href="/admin/kontakti" className="adm-back">‹ Kontakti</Link>
      <ContactCard c={contact} single />
      <details className="adm-fold">
        <summary>Što reći</summary>
        <dl className="adm-talk">
          {TALK.map(([q, a]) => (
            <div key={q}>
              <dt>{q}</dt>
              <dd>{a}</dd>
            </div>
          ))}
        </dl>
      </details>
      {events.length ? (
        <details className="adm-fold">
          <summary>Što je bilo do sada</summary>
          <ul className="adm-events">
            {events.map((e) => (
              <li key={e.id}>
                <span>{EVENTS[e.type] ?? e.type}</span>
                <span className="adm-date">{hrDate(e.at)}</span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      <details className="adm-fold">
        <summary>Podaci i bilješka</summary>
        <ContactForm c={contact} />
        <details className="adm-del">
          <summary>Obriši kontakt</summary>
          <form action={deleteContact}>
            <input type="hidden" name="id" value={contact.id} />
            <p>Kontakt i sve što je uz njega zapisano bit će trajno obrisani.</p>
            <button className="adm-btn adm-btn--red">Da, obriši</button>
          </form>
        </details>
      </details>
    </>
  );
}
