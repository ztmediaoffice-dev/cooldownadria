import { InquiryItem } from "@/components/admin/InquiryItem";
import { requireUser } from "@/lib/admin/auth";
import { inquiries } from "@/lib/admin/data";

export default async function Page() {
  await requireUser();
  const all = await inquiries();
  const open = all.filter((q) => !q.done);
  const done = all.filter((q) => q.done);
  return (
    <>
      <h1 className="adm-h1">Upiti s weba</h1>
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
    </>
  );
}
