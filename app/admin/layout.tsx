import type { Metadata } from "next";
import "./admin.css";

// Bez ovoga bi build bez baze stranice panela spremio kao statične.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "Prodaja | Cooldown Adria" },
  description: "",
  robots: { index: false, follow: false, nocache: true },
  alternates: {},
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className="adm">{children}</div>;
}
