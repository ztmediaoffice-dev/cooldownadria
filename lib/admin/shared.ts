// Popisi i tekstovi panela, bez tajni: koriste ih i server i preglednik.

export const CHANNELS = ["Fizioterapija", "Sport", "Liječnici", "Ljekarne", "Distribucija", "Novi kanali", "Za razjasniti"];
export const ROLES = ["Otvara vrata", "Odlučuje", "Koristi", "Preprodaje"];
export const ROUNDS: Record<number, string> = {
  1: "1. Fizioterapeuti",
  2: "2. Poliklinike i distribucija",
  3: "3. Klubovi, savezi i liječnici",
  4: "4. Velika imena i sponzorstva",
  5: "5. Ljekarne i veledrogerije",
  0: "Čeka potvrdu proizvođača",
};
export const STAGES: Record<string, string> = {
  novo: "Za nazvati",
  kontaktiran: "Razgovarali ste",
  prikaz: "Dogovoren prikaz",
  prikaz_odrzan: "Proizvod pokazan",
  uzorak: "Uzorak",
  ponuda: "Ponuda",
  rezervacija: "Rezervacija",
  narudzba: "Narudžba",
  ponovljena: "Ponovljena narudžba",
  odbio: "Ne zanima",
};
export const DEALS: { id: string; label: string; step: string }[] = [
  { id: "prikaz", label: "Prikaz proizvoda", step: "Pokazati proizvod" },
  { id: "uzorak", label: "Uzorak", step: "Pitati kako je prošao uzorak" },
  { id: "ponuda", label: "Ponuda", step: "Pitati za ponudu" },
  { id: "rezervacija", label: "Rezervacija", step: "Potvrditi rezervaciju" },
  { id: "narudzba", label: "Plaćena narudžba", step: "Pitati treba li još" },
];
export const REASONS = ["Cijena", "Koristi led", "Nema potrebu", "Traži dokumente", "Čeka isporuku", "Ima dobavljača", "Drugo"];
export const EVENTS: Record<string, string> = {
  pokusaj: "Bez odgovora",
  kasnije: "Razgovor, javiti se kasnije",
  prikaz: "Dogovoren prikaz proizvoda",
  prikaz_odrzan: "Proizvod pokazan",
  uzorak: "Dogovoren uzorak",
  ponuda: "Dogovorena ponuda",
  rezervacija: "Rezervacija",
  narudzba: "Narudžba",
  ponovljena: "Ponovljena narudžba",
  odbio: "Ne zanima",
};

export type Contact = {
  id: string;
  name: string;
  phone: string;
  email: string;
  org: string;
  city: string;
  channel: string;
  area: string;
  about: string;
  via: string;
  role: string;
  tone: "ti" | "vi";
  round: number;
  stage: string;
  next_step: string;
  due: string | null;
  reason: string;
  note: string;
};
export type Inquiry = {
  id: string;
  mode: string;
  data: Record<string, string>;
  created: string;
  done: boolean;
  contact_id: string | null;
};

export const MODES: Record<string, string> = { narudzba: "Rezervacija", zahtjev: "Zahtjev partnera", kontakt: "Poruka" };

/** 091… → 38591…, +385… → 385…. Prazno ako broj nije upotrebljiv. */
export function waNumber(phone: string) {
  let d = phone.replace(/[^\d+]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  else if (d.startsWith("00")) d = d.slice(2);
  else if (d.startsWith("0")) d = "385" + d.slice(1);
  return /^[1-9]\d{7,14}$/.test(d) ? d : "";
}
export function hrDate(iso: string | null) {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${d}.${m}.${y}.`;
}

/** Prijedlog poruke; prije slanja se može promijeniti. Tvrdnje su iz registra. */
export function firstMessage(c: Pick<Contact, "name" | "tone" | "role" | "via" | "channel" | "stage">) {
  const first = c.name.replace(/^dr\.\s*/i, "").split(/[\s(]/)[0];
  const ti = c.tone === "ti";
  if (c.stage !== "novo") {
    return ti
      ? `Bok ${first}, javljam se kao što smo dogovorili. Kada ti odgovara da se čujemo?`
      : "Poštovani, javljam se kao što smo dogovorili. Kada vam odgovara da se čujemo?";
  }
  if (c.role === "Otvara vrata") {
    return ti
      ? `Bok ${first}, trebam malu uslugu. Zastupam švicarski Cool Down, hlađenje bez leda, i tražim nekoga u struci komu bih ga mogao pokazati. Najlakše mi je da ga prvo ti pitaš smijem li nazvati. Ako pristane, pošalji mi broj.`
      : "Poštovani, zastupam švicarski Cool Down, hlađenje bez leda. Znate li nekoga u struci komu bih ga mogao pokazati? Ako pristane, rado ću ga nazvati.";
  }
  if (ti) {
    const where = c.channel === "Fizioterapija" ? " u ordinaciji" : "";
    return `Bok ${first}, zastupam švicarski Cool Down za Hrvatsku i Sloveniju i mislim da bi ti mogao koristiti${where}. To je hladni oblog bez leda i zamrzivača: pamučni zavoj natopljen ICE FLUID-om, hladi 2 do 3 sata i ne ograničava pokrete. Volio bih ti ga pokazati uživo, treba mi 5 minuta. Kada ti odgovara?`;
  }
  const via = c.via ? ` Javljam se na preporuku: ${c.via}.` : "";
  return `Poštovani, ja sam Milan iz Cooldown Adrije, generalnog distributera švicarskog proizvođača Cool Down AG za Hrvatsku i Sloveniju.${via} Cool Down je hladni oblog koji ne treba led ni zamrzivač i hladi 2 do 3 sata. Rado bih vam ga pokazao uživo, traje oko 5 minuta. Kada vam odgovara?`;
}

export const TALK: [string, string][] = [
  ["Što je Cool Down?", "Pamučni zavoj natopljen ICE FLUID-om. Snižava temperaturu tkiva za 7 do 10 °C, hladi 2 do 3 sata i ne stvara ozebline. Pacijent ga sam stavlja i skida."],
  ["„Imamo led.”", "Led se skida nakon najviše 20 minuta, a Cool Down hladi 2 do 3 sata i ne treba zamrzivač."],
  ["Je li to gel ili sprej?", "Nije. To je tekući koncentrat koji se miješa s vodom i kojim se natapa pamučni zavoj."],
  ["Gdje je dokaz?", "Randomizirana studija na 36 pacijenata nakon operacije prednjeg križnog ligamenta (BMJ Open Sport & Exercise Medicine, 2019). Nakon 30 dana mišićni presjek nije se značajno smanjio u Cool Down skupini, a u skupini s hladnim paketom i bez hlađenja jest. Studija je mala, 12 pacijenata po skupini."],
  ["Koliko košta?", "Ovisi o setu i količini. Nakon prikaza šaljem pisanu ponudu."],
  ["Kada ga mogu dobiti?", "Isporuke kreću početkom 2027. Rezervacija ne obvezuje i ništa se ne plaća."],
  ["Kada se ne smije koristiti?", "U trudnoći i dojenju te kod dojenčadi i djece lakše od 10 kg. Otvorene rane, ogrebotine, svježi ožiljci i ekcem prvo se prekriju vodootpornim flasterom ili folijom, nikad izravno. ICE FLUID je lako zapaljiv."],
  ["CE oznaka i uvoznik?", "„Dokumente ću vam poslati čim ih potvrdim s proizvođačem.” Ne odgovaraj napamet."],
  ["Ne govori", "Liječi, smanjuje otok, klinički dokazano, bez rizika, brže zacjeljivanje, manje lijekova."],
];
