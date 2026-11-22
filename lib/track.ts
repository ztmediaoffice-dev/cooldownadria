// Mjerenje za oglase (Google Analytics 4, Google Ads, Meta piksel).
// Isključeno dok se u Vercelu ne upišu ID-jevi (vidi .env.example). Bez ID-jeva
// nema bannera, skripti ni kolačića, a stranica /kolacici piše da praćenja nema.
// Skripte se učitavaju tek nakon privole (components/Tracking.tsx).

export const TRACKING = {
  ga: process.env.NEXT_PUBLIC_GA_ID ?? "", // G-XXXXXXX
  ads: process.env.NEXT_PUBLIC_GADS_ID ?? "", // AW-XXXXXXXXX
  adsLead: process.env.NEXT_PUBLIC_GADS_LEAD_LABEL ?? "", // oznaka konverzije „Upit s weba”
  adsContact: process.env.NEXT_PUBLIC_GADS_CONTACT_LABEL ?? "", // oznaka konverzije „Klik na WhatsApp ili telefon”
  pixel: process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "",
};

export const trackingEnabled = Boolean(TRACKING.ga || TRACKING.ads || TRACKING.pixel);

export const CONSENT_KEY = "cda_privola";
export const CONSENT_EVENT = "cda:privola-postavke";

export type ConsentChoice = "prihvaceno" | "odbijeno";

type Fn = (...args: unknown[]) => void;
declare global {
  interface Window {
    gtag?: Fn;
    fbq?: Fn;
    dataLayer?: unknown[];
  }
}

export function readConsent(): ConsentChoice | null {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as { odluka?: string };
    return v.odluka === "prihvaceno" || v.odluka === "odbijeno" ? v.odluka : null;
  } catch {
    return null;
  }
}

export function saveConsent(odluka: ConsentChoice) {
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ odluka, datum: new Date().toISOString(), v: 1 }));
  } catch {}
}

/** Ponovno otvara banner (link „Postavke kolačića” u footeru i na /kolacici). */
export function openConsentSettings() {
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

/** Upit uspješno poslan (narudžba, demonstracija, uzorak, ponuda, poruka). */
export function trackLead(kind: string) {
  if (!trackingEnabled) return;
  try {
    window.gtag?.("event", "generate_lead", { lead_type: kind });
    if (TRACKING.ads && TRACKING.adsLead) {
      window.gtag?.("event", "conversion", { send_to: `${TRACKING.ads}/${TRACKING.adsLead}` });
    }
    window.fbq?.("track", "Lead", { content_category: kind });
  } catch {}
}

/** Klik na WhatsApp, telefon ili e-mail. */
export function trackContact(channel: "whatsapp" | "telefon" | "email") {
  if (!trackingEnabled) return;
  try {
    window.gtag?.("event", "contact", { method: channel });
    if (TRACKING.ads && TRACKING.adsContact) {
      window.gtag?.("event", "conversion", { send_to: `${TRACKING.ads}/${TRACKING.adsContact}` });
    }
    window.fbq?.("track", "Contact", { content_category: channel });
  } catch {}
}
