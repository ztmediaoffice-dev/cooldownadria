// Popisi i tekstovi panela, bez tajni: koriste ih i server i preglednik.

export const CHANNELS = ["Fizioterapija", "Poliklinike", "Nogomet", "Sport", "Liječnici", "Ljekarne", "Distribucija", "Novi kanali", "Za razjasniti"];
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
  novo: "Za kontaktirati",
  poruka: "Poruka poslana",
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
/** Koliko je odnos napredovao, od 0 do 6 (prsten oko slike). */
export const STEPS: Record<string, number> = {
  novo: 0, odbio: 0, poruka: 1, kontaktiran: 2, prikaz: 3, uzorak: 3, prikaz_odrzan: 4, ponuda: 4, rezervacija: 5, narudzba: 6, ponovljena: 6,
};

export const GROUPS = [
  { id: "danas", label: "Danas" },
  { id: "fizio", label: "Fizioterapeuti" },
  { id: "poliklinike", label: "Poliklinike" },
  { id: "nogomet", label: "Nogomet" },
  { id: "sport", label: "Drugi sportovi" },
  { id: "lijecnici", label: "Liječnici" },
  { id: "ljekarne", label: "Ljekarne" },
  { id: "distribucija", label: "Distributeri" },
  { id: "ostalo", label: "Ostali" },
  { id: "ceka", label: "Na čekanju" },
];
export function groupOf(c: Pick<Contact, "round" | "channel" | "area">) {
  if (c.round === 0) return "ceka";
  if (c.channel === "Poliklinike" || /poliklinik/i.test(c.area)) return "poliklinike";
  if (c.channel === "Nogomet" || (c.channel === "Sport" && /nogomet|futsal/i.test(c.area))) return "nogomet";
  const m: Record<string, string> = {
    Fizioterapija: "fizio", Sport: "sport", "Liječnici": "lijecnici", Ljekarne: "ljekarne", Distribucija: "distribucija",
  };
  return m[c.channel] ?? "ostalo";
}
export function addDays(iso: string, n: number) {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const DEALS: { id: string; label: string; step: string }[] = [
  { id: "prikaz", label: "Prikaz proizvoda", step: "Pokazati proizvod" },
  { id: "uzorak", label: "Uzorak", step: "Pitati kako je prošao uzorak" },
  { id: "ponuda", label: "Ponuda", step: "Pitati za ponudu" },
  { id: "rezervacija", label: "Rezervacija", step: "Potvrditi rezervaciju" },
  { id: "narudzba", label: "Plaćena narudžba", step: "Pitati treba li još" },
];
export const REASONS = ["Cijena", "Koristi led", "Nema potrebu", "Traži dokumente", "Čeka isporuku", "Ima dobavljača", "Drugo"];
export const EVENTS: Record<string, string> = {
  poruka: "WhatsApp poruka",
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
  message: string;
  greet: string;
  sort: number;
  photo_v: number;
  photo_credit: string;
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

/** Jedan telefonski broj, i fiksni i strani. */
export function validPhone(phone: string) {
  const d = phone.replace(/\(0\)/, "").replace(/[\s()./-]/g, "");
  return !/[/,;]/.test(phone) && /^\+?\d{6,15}$/.test(d);
}
/** Broj za WhatsApp ili prazno. Bez pozivnog broja države prihvaća samo hrvatske mobitele, da poruka ne ode krivoj osobi. */
export function waNumber(phone: string) {
  if (!validPhone(phone)) return "";
  const d = phone.replace(/\(0\)/, "").replace(/[^\d+]/g, "");
  if (d.startsWith("+") || d.startsWith("00")) {
    const n = d.replace(/^(\+|00)/, "").replace(/^(385|386)0/, "$1");
    return /^[1-9]\d{7,14}$/.test(n) ? n : "";
  }
  if (/^38[56][1-9]\d{6,9}$/.test(d)) return d;
  const m = /^0?(9[125789]\d{6,7})$/.exec(d);
  return m ? "385" + m[1] : "";
}
export function hrDate(iso: string | null) {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${d}.${m}.${y}.`;
}

/** Prijedlog poruke; prije slanja se može promijeniti. Tvrdnje su iz registra. */
function defaultMessage(c: Contact) {
  const first = c.name.replace(/^dr\.\s*/i, "").split(/[\s(]/)[0];
  const ti = c.tone === "ti";
  if (c.role === "Otvara vrata") {
    return ti
      ? `${c.greet || `Bok ${first}`}, trebam malu uslugu. Zastupam švicarski Cool Down, hlađenje bez leda, i tražim nekoga u struci komu bih ga mogao pokazati. Najlakše mi je da ga prvo ti pitaš smijem li nazvati. Ako pristane, pošalji mi broj.`
      : `${c.greet || "Dobar dan"}, zastupam švicarski Cool Down, hlađenje bez leda. Znate li nekoga u struci komu bih ga mogao pokazati? Ako pristane, rado ću ga nazvati.`;
  }
  if (ti) {
    const where = c.channel === "Fizioterapija" ? " u ordinaciji" : "";
    return `${c.greet || `Bok ${first}`}, zastupam švicarski Cool Down za Hrvatsku i Sloveniju i mislim da bi ti mogao koristiti${where}. To je hladni oblog bez leda i zamrzivača: pamučni zavoj natopljen ICE FLUID-om, hladi 2 do 3 sata i ne ograničava pokrete. Volio bih ti ga pokazati uživo, treba mi 5 minuta. Kada ti odgovara?`;
  }
  return `${c.greet || "Dobar dan"}, ja sam Milan iz Cooldown Adrije, generalnog distributera švicarskog proizvođača Cool Down AG za Hrvatsku i Sloveniju. Cool Down je hladni oblog koji ne treba led ni zamrzivač i hladi 2 do 3 sata. Rado bih vam ga pokazao uživo, traje oko 5 minuta. Kada vam odgovara?`;
}

const FOLLOW: Record<string, [ti: string, vi: string]> = {
  poruka: [
    "samo kratko, da se poruka o Cool Downu ne izgubi. Ako ti odgovara, pokažem ti ga uživo, treba mi 5 minuta.",
    "samo kratko, da se poruka o Cool Downu ne izgubi. Ako vam odgovara, rado ću vam ga pokazati, traje oko 5 minuta.",
  ],
  kontaktiran: [
    "javljam se kao što smo dogovorili. Kada ti odgovara da se čujemo?",
    "javljam se kao što smo dogovorili. Kada vam odgovara da se čujemo?",
  ],
  prikaz: [
    "javljam se zbog Cool Downa. Vrijedi li i dalje naš termin?",
    "javljam se zbog Cool Downa. Vrijedi li i dalje naš termin?",
  ],
  prikaz_odrzan: [
    "kako ti se čini Cool Down? Ako imaš pitanje, tu sam.",
    "kako vam se čini Cool Down? Ako imate pitanje, slobodno mi pišite.",
  ],
  uzorak: ["kako je prošao uzorak Cool Downa?", "kako je prošao uzorak Cool Downa?"],
  ponuda: [
    "javljam se zbog ponude za Cool Down. Imaš li pitanje?",
    "javljam se zbog ponude za Cool Down. Imate li pitanje?",
  ],
  rezervacija: [
    "javljam se zbog rezervacije Cool Downa. Isporuke kreću početkom 2027. Imaš li pitanje?",
    "javljam se zbog rezervacije Cool Downa. Isporuke kreću početkom 2027. Imate li pitanje?",
  ],
  narudzba: ["treba li ti još Cool Downa ili zavoja?", "trebate li još Cool Downa ili zavoja?"],
};

/** Poruka za jedan klik: prvi put pripremljena za tu osobu, kasnije prema tome dokle su stigli. */
export function messageFor(c: Contact) {
  if (c.stage === "novo") return c.message || defaultMessage(c);
  const ti = c.tone === "ti";
  const first = c.name.replace(/^dr\.\s*/i, "").split(/[\s(]/)[0];
  const greet = c.greet || (ti ? `Bok ${first}` : "Dobar dan");
  const f = FOLLOW[c.stage === "ponovljena" ? "narudzba" : c.stage] ?? FOLLOW.kontaktiran;
  return `${greet}, ${f[ti ? 0 : 1]}`;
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
