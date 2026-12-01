import Link from "next/link";
import { ContactForm } from "@/components/admin/ContactForm";
import { requireUser } from "@/lib/admin/auth";

export default async function Page() {
  await requireUser();
  return (
    <>
      <Link href="/admin/kontakti" className="adm-back">‹ Kontakti</Link>
      <h1 className="adm-h1">Novi kontakt</h1>
      <ContactForm />
    </>
  );
}
