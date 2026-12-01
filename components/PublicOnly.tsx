"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Zaglavlje, podnožje i mjerenje javnog weba; ne prikazuju se u panelu (/admin). */
export function PublicOnly({ children }: { children: ReactNode }) {
  const p = usePathname();
  return p === "/admin" || p.startsWith("/admin/") ? null : <>{children}</>;
}
