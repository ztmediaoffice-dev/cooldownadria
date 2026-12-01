import { ChevronLeft } from "lucide-react";
import Link from "next/link";

/** Okvir manjih ekrana (upiti, brojevi, podaci): povratak na glavni ekran uvijek na istom mjestu. */
export function Sub({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="adm-page">
      <Link href="/admin" className="adm-back"><ChevronLeft size={20} aria-hidden="true" /> Panel</Link>
      {title ? <h1 className="adm-h1">{title}</h1> : null}
      {children}
    </div>
  );
}
