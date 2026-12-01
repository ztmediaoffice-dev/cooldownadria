import { InquiryItem } from "@/components/admin/InquiryItem";
import { Sub } from "@/components/admin/Sub";
import { requireUser } from "@/lib/admin/auth";
import { inquiries } from "@/lib/admin/data";

export default async function Page() {
  await requireUser();
  const all = await inquiries();
  const open = all.filter((q) => !q.done);
  const done = all.filter((q) => q.done);
  return (
    <Sub title="Upiti s weba">
      {open.length === 0 ? <p className="adm-empty">Nema novih upita.</p> : null}
      <div className="adm-cards">
        {open.map((q) => (
          <InquiryItem key={q.id} q={q} />
        ))}
      </div>
      {done.length ? (
        <details className="adm-fold">
          <summary>Riješeno ({done.length})</summary>
          <div className="adm-cards">
            {done.map((q) => (
              <InquiryItem key={q.id} q={q} />
            ))}
          </div>
        </details>
      ) : null}
    </Sub>
  );
}
