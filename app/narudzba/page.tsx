import type { Metadata } from "next";
import { pageUrls } from "@/lib/seo";
import { InquiryForm } from "@/components/InquiryForm";
import { PageHero } from "@/components/Sections";
import { OrderWhatsApp } from "@/components/OrderWhatsApp";
import { PARTS_OPTION, catalogByName } from "@/lib/content";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  // SEO tekstovi 14.11.2026. (SEO-KLJUCNE-RIJECI.md); bez en i em crtica.
  title: "Cool Down cijena i rezervacija",
  description:
    "Rezervirajte Cool Down set. Isporuke kreću početkom 2027. Rezervacija ništa ne obvezuje, a cijenu i uvjete dostave šaljemo na upit.",
  ...pageUrls("/narudzba"),
};

export default async function Page({ searchParams }: { searchParams: Promise<{ proizvod?: string }> }) {
  const { proizvod } = await searchParams;
  // ?proizvod=<naziv> popunjava prvi red; PARTS_OPTION mijenja naslov i uvod (dijelovi).
  const item = proizvod ? catalogByName(proizvod) : undefined;
  const parts = proizvod === PARTS_OPTION;
  return (
    <div className="page-calm">
      <PageHero
        crumbs={[{ label: "Rezervacija" }]}
        title={parts ? "Rezervacija pojedinačnih dijelova" : "Rezervirajte svoj set"}
        lead={
          parts
            ? "Isporuke kreću početkom 2027. Odaberite dijelove i količine i rezervirajte ih sada. Prije isporuke javit ćemo vam se s cijenom i uvjetima dostave, a narudžbu potvrđujete tek tada. Rezervacija ništa ne obvezuje."
            : "Isporuke kreću početkom 2027. Odaberite proizvode i rezervirajte ih sada. Prije isporuke javit ćemo vam se s cijenom i uvjetima dostave, a narudžbu potvrđujete tek tada. Rezervacija ništa ne obvezuje."
        }
      />
      <section className="sect sect--tight-top">
        <div className="wrap split">
          <div className="aside-card">
            <p>
              <strong>Što slijedi:</strong> prije početka isporuka javit ćemo vam se e-mailom ili telefonom.
            </p>
            <p>{SITE.delivery}.</p>
            {SITE.whatsapp ? (
              <p>
                <OrderWhatsApp
                  fallback={
                    parts
                      ? "Pozdrav, želim rezervirati pojedinačne dijelove za Cool Down."
                      : `Pozdrav, želim rezervirati Cool Down ${item?.name ?? "set"}.`
                  }
                />
              </p>
            ) : null}
            <p>
              Radije pišete? <a className="textlink" href={`mailto:${SITE.email}`}>{SITE.email}</a>
            </p>
          </div>
          <InquiryForm mode="narudzba" defaultItems={item ? [item.id] : undefined} />
        </div>
      </section>
    </div>
  );
}
