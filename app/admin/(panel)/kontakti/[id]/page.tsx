import { notFound } from "next/navigation";
import { deleteContact, deletePhoto } from "@/app/admin/actions";
import { ContactForm } from "@/components/admin/ContactForm";
import { Person } from "@/components/admin/Person";
import { Sub } from "@/components/admin/Sub";
import { requireUser } from "@/lib/admin/auth";
import { getContact, todayIso } from "@/lib/admin/data";
import { EVENTS, hrDate, TALK } from "@/lib/admin/shared";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const d = await getContact((await params).id);
  if (!d) notFound();
  const { contact, events } = d;
  return (
    <Sub>
      <Person key={`${contact.id}-${contact.stage}-${contact.message}`} c={contact} today={await todayIso()} />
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
      <details className="adm-fold" open>
        <summary>Podaci i bilješka</summary>
        <ContactForm c={contact} />
        {contact.photo_v ? (
          <form action={deletePhoto} className="adm-stack">
            <input type="hidden" name="id" value={contact.id} />
            <button className="adm-btn adm-btn--line">Ukloni sliku</button>
          </form>
        ) : null}
        <details className="adm-del">
          <summary>Obriši kontakt</summary>
          <form action={deleteContact}>
            <input type="hidden" name="id" value={contact.id} />
            <p>Kontakt i sve što je uz njega zapisano bit će trajno obrisani.</p>
            <button className="adm-btn adm-btn--red">Da, obriši</button>
          </form>
        </details>
      </details>
    </Sub>
  );
}
