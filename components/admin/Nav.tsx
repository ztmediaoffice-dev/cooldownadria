"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Danas" },
  { href: "/admin/kontakti", label: "Kontakti" },
  { href: "/admin/upiti", label: "Upiti" },
  { href: "/admin/postavke", label: "Više" },
];

export function Nav({ open }: { open: number }) {
  const p = usePathname();
  return (
    <nav className="adm-nav" aria-label="Panel">
      {ITEMS.map((i) => {
        const on = i.href === "/admin" ? p === i.href : p.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} aria-current={on ? "page" : undefined}>
            {i.label}
            {i.href === "/admin/upiti" && open > 0 ? <span className="adm-badge">{open}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}
