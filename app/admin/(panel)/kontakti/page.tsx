import { ContactList } from "@/components/admin/ContactList";
import { requireUser } from "@/lib/admin/auth";
import { allContacts } from "@/lib/admin/data";

export default async function Page() {
  await requireUser();
  const all = await allContacts();
  return (
    <ContactList
      items={all.map(({ id, name, org, city, channel, stage, round, about, phone }) => ({
        id, name, org, city, channel, stage, round, about, phone: Boolean(phone),
      }))}
    />
  );
}
