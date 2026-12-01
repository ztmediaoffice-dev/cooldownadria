import { ContactForm } from "@/components/admin/ContactForm";
import { Sub } from "@/components/admin/Sub";
import { requireUser } from "@/lib/admin/auth";

export default async function Page() {
  await requireUser();
  return (
    <Sub title="Novi kontakt">
      <ContactForm />
    </Sub>
  );
}
