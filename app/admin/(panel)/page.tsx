import { Cockpit } from "@/components/admin/Cockpit";
import { requireUser } from "@/lib/admin/auth";
import { allContacts, goals, openInquiries, todayIso } from "@/lib/admin/data";

export default async function Page() {
  await requireUser();
  const [items, g, open, today] = [await allContacts(), await goals(), await openInquiries(), await todayIso()];
  return <Cockpit items={items} today={today} goals={g} inquiries={open} />;
}
