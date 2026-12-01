import { logout, logoutAll } from "@/app/admin/auth-actions";
import { Sub } from "@/components/admin/Sub";
import { requireUser } from "@/lib/admin/auth";
import { TALK } from "@/lib/admin/shared";

export default async function Page() {
  const u = await requireUser();
  return (
    <Sub title="Više">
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
      <div className="adm-stack">
        <a className="adm-btn adm-btn--line" href="/admin/izvoz?sto=kontakti">Preuzmi kontakte za Excel</a>
        <a className="adm-btn adm-btn--line" href="/admin/izvoz?sto=upiti">Preuzmi upite za Excel</a>
        <form action={logout}>
          <button className="adm-btn adm-btn--line">Odjavi se</button>
        </form>
        <form action={logoutAll}>
          <button className="adm-btn adm-btn--line">Odjavi me na svim uređajima</button>
        </form>
      </div>
      <p className="adm-muted">Prijavljen: {u.email}</p>
    </Sub>
  );
}
