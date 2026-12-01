import { PhoneList } from "@/components/admin/PhoneList";
import { Sub } from "@/components/admin/Sub";
import { requireUser } from "@/lib/admin/auth";
import { allContacts } from "@/lib/admin/data";

export default async function Page() {
  await requireUser();
  const all = (await allContacts())
    .filter((c) => !c.phone && c.round > 0)
    .sort((a, b) => a.round - b.round || a.name.localeCompare(b.name, "hr"));
  return (
    <Sub title="Upiši brojeve">
      <p className="adm-goal">Upiši broj i prijeđi na sljedeći. Sprema se samo. Strane brojeve upiši s pozivnim, npr. +386.</p>
      {all.length ? (
        <PhoneList items={all.map((c) => ({ id: c.id, name: c.name, hint: c.org || c.city || c.about }))} />
      ) : (
        <p className="adm-empty">Svi kontakti imaju broj.</p>
      )}
    </Sub>
  );
}
