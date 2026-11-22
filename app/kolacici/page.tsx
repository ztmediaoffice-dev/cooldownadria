import type { Metadata } from "next";
import { pageUrls } from "@/lib/seo";
import { PageHero } from "@/components/Sections";
import { ConsentSettingsLink } from "@/components/Tracking";
import { trackingEnabled } from "@/lib/track";

export const metadata: Metadata = {
  title: "Kolačići",
  description: trackingEnabled
    ? "Koje kolačiće Cooldown Adria koristi uz vašu privolu (Google Analytics, Google Ads, Meta piksel), koliko se čuvaju i kako promijeniti odluku."
    : "Stranica Cooldown Adria ne koristi kolačiće za analitiku ni oglašavanje. Što pamtimo tijekom posjeta i kada se to briše.",
  ...pageUrls("/kolacici") };

export default function Page() {
  return (
    <div className="page-calm">
      <PageHero crumbs={[{ label: "Kolačići" }]} title="Kolačići" />
      <section className="sect sect--tight-top">
        <div className="wrap">
          {trackingEnabled ? (
            <div className="prose">
              <p>
                Uz vašu privolu stranica koristi kolačiće za mjerenje posjeta i oglasa. Bez privole ništa od toga se ne
                učitava, a stranica radi jednako.
              </p>
              <h2>Što koristimo uz privolu</h2>
              <ul>
                <li>
                  <strong>Google Analytics</strong> (Google Ireland Limited): kolačići _ga i _ga_*, čuvaju se do 2
                  godine. Mjere koje se stranice posjećuju i odakle posjetitelji dolaze.
                </li>
                <li>
                  <strong>Google Ads</strong> (Google Ireland Limited): kolačić _gcl_au, čuva se do 90 dana. Mjeri
                  upite koji dolaze s Googleovih oglasa.
                </li>
                <li>
                  <strong>Meta piksel</strong> (Meta Platforms Ireland Limited): kolačić _fbp, čuva se do 90 dana.
                  Mjeri oglase na Facebooku i Instagramu i omogućuje prikaz oglasa posjetiteljima stranice.
                </li>
              </ul>
              <h2>Što pamtimo bez privole</h2>
              <p>
                Vašu odluku o privoli pamtimo u pregledniku dok je ne promijenite. Tijekom posjeta pamtimo i izvor
                dolaska na stranicu, kako bismo znali s kojeg je oglasa ili materijala stigao upit. Taj se podatak briše
                kad zatvorite preglednik.
              </p>
              <p>
                Odluku možete promijeniti u bilo kojem trenutku: <ConsentSettingsLink className="linklike textlink" />.
                Više o obradi podataka piše u pravilima privatnosti.
              </p>
            </div>
          ) : (
          <div className="prose">
            <p>
              Stranica trenutno ne koristi kolačiće za analitiku ni oglašavanje. Tijekom posjeta u pregledniku pamtimo
              samo izvor dolaska na stranicu, kako bismo znali s kojeg je oglasa ili materijala stigao upit. Taj se podatak
              briše kad zatvorite preglednik.
            </p>
            <p>
              Ako uvedemo analitiku ili oglasne kolačiće, prije toga ćemo vas pitati za pristanak i ažurirati ovu
              stranicu.
            </p>
          </div>
          )}
        </div>
      </section>
    </div>
  );
}
