import type { Metadata } from "next";
import { pageUrls } from "@/lib/seo";
import { PageHero } from "@/components/Sections";
import { SITE } from "@/lib/site";
import { trackingEnabled } from "@/lib/track";

export const metadata: Metadata = {
  title: "Pravila privatnosti",
  description: "Kako Cooldown Adria prikuplja, koristi i čuva osobne podatke iz narudžbi, zahtjeva i poruka te koja su vaša prava.",
  ...pageUrls("/privatnost") };

export default function Page() {
  const company = SITE.company.name || "Cooldown Adria";
  return (
    <div className="page-calm">
      <PageHero crumbs={[{ label: "Privatnost" }]} title="Pravila privatnosti" />
      <section className="sect sect--tight-top">
        <div className="wrap">
          <div className="prose">
            <p>
              Voditelj obrade je {company}
              {SITE.company.address ? `, ${SITE.company.address}` : ""}. Za pitanja o osobnim podacima pišite na{" "}
              <a className="textlink" href={`mailto:${SITE.email}`}>
                {SITE.email}
              </a>
              .
            </p>
            <h2>Koje podatke prikupljamo</h2>
            <p>
              Kad pošaljete narudžbu, zahtjev ili poruku, prikupljamo podatke koje upišete: ime i prezime, e-mail,
              telefon, grad, naziv ustanove i sadržaj poruke. Uz upit bilježimo i stranicu s koje je poslan te izvor
              dolaska na stranicu, na primjer oglas ili tiskani materijal.
            </p>
            <h2>Zašto</h2>
            <p>
              Podatke koristimo samo da odgovorimo na vaš upit, pošaljemo ponudu i dogovorimo isporuku ili
              demonstraciju. Pravna osnova je vaša privola i poduzimanje radnji prije sklapanja ugovora.
            </p>
            <h2>Koliko dugo</h2>
            <p>
              Podatke čuvamo dok je to potrebno za obradu upita i poslovni odnos te onoliko koliko to zahtijevaju propisi.
            </p>
            <h2>Tko ih još vidi</h2>
            <p>
              Upit se dostavlja e-poštom i sprema u našu internu evidenciju, kojoj pristupaju samo ovlaštene osobe. Za
              to koristimo pružatelje usluga slanja e-pošte, smještaja stranice i baze podataka. Podatke ne prodajemo i
              ne dajemo trećima za njihov marketing.
            </p>
            {trackingEnabled ? (
              <>
                <h2>Mjerenje posjeta i oglasa (samo uz privolu)</h2>
                <p>
                  Ako prihvatite kolačiće, Google (Google Ireland Limited) i Meta (Meta Platforms Ireland Limited) primaju
                  podatke o vašem posjetu: koje ste stranice otvorili, s kojeg ste oglasa došli, vrstu uređaja i
                  preglednika te jeste li poslali upit. Sadržaj upita (ime, e-mail, telefon i poruku) im ne šaljemo.
                  Podatke koristimo za mjerenje oglasa i za prikaz oglasa ljudima koji su posjetili stranicu. Pravna
                  osnova je vaša privola, koju možete povući u bilo kojem trenutku na stranici o kolačićima. Google i Meta
                  podatke mogu prenositi u SAD, u okviru sustava EU-US Data Privacy Framework.
                </p>
              </>
            ) : null}
            <h2>Vaša prava</h2>
            <p>
              Možete zatražiti uvid u podatke, njihov ispravak ili brisanje, ograničenje obrade i prijenos podataka te povući
              privolu u bilo kojem trenutku. Pritužbu možete podnijeti Agenciji za zaštitu osobnih podataka (AZOP).
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
