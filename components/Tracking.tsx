"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  CONSENT_EVENT,
  TRACKING,
  readConsent,
  saveConsent,
  trackContact,
  type ConsentChoice,
} from "@/lib/track";

// Banner za privolu i učitavanje Google taga i Meta piksela.
// Renderira se samo kad postoji barem jedan ID (app/layout.tsx).
// Ništa se ne učitava ni ne sprema u kolačiće prije nego posjetitelj klikne „Prihvaćam”.

function loadScript(src: string) {
  if (document.querySelector(`script[src="${src}"]`)) return;
  const s = document.createElement("script");
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

function loadGoogle() {
  const id = TRACKING.ga || TRACKING.ads;
  if (!id || window.gtag) return;
  window.dataLayer = window.dataLayer || [];
  // gtag mora koristiti `arguments`, kao u Googleovom isječku.
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
  });
  window.gtag("consent", "update", {
    ad_storage: "granted",
    ad_user_data: "granted",
    ad_personalization: "granted",
    analytics_storage: "granted",
  });
  window.gtag("js", new Date());
  if (TRACKING.ga) window.gtag("config", TRACKING.ga);
  if (TRACKING.ads) window.gtag("config", TRACKING.ads);
  loadScript(`https://www.googletagmanager.com/gtag/js?id=${id}`);
}

function loadMeta() {
  if (!TRACKING.pixel || window.fbq) return;
  type Fbq = ((...a: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue: unknown[]; loaded: boolean; version: string; push?: unknown };
  const fbq = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  } as Fbq;
  fbq.queue = [];
  fbq.loaded = true;
  fbq.version = "2.0";
  fbq.push = fbq;
  window.fbq = fbq;
  loadScript("https://connect.facebook.net/en_US/fbevents.js");
  window.fbq("init", TRACKING.pixel);
  window.fbq("track", "PageView");
}

function clearTrackingCookies() {
  const host = window.location.hostname;
  const domains = ["", host, `.${host}`, `.${host.split(".").slice(-2).join(".")}`];
  for (const c of document.cookie.split(";")) {
    const name = c.split("=")[0].trim();
    if (!/^(_ga|_gid|_gcl|_fbp|_fbc)/.test(name)) continue;
    for (const d of domains) {
      document.cookie = `${name}=; Max-Age=0; path=/${d ? `; domain=${d}` : ""}`;
    }
  }
}

// Odluka o privoli kao vanjsko stanje (localStorage); na serveru je „nepoznato”.
const CHANGE_EVENT = "cda:privola-promjena";
function subscribe(cb: () => void) {
  window.addEventListener(CHANGE_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(CHANGE_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}
const getSnapshot = (): ConsentChoice | "nema" => readConsent() ?? "nema";
const getServerSnapshot = (): "server" => "server";

export function Tracking() {
  const stored = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const choice: ConsentChoice | null = stored === "prihvaceno" || stored === "odbijeno" ? stored : null;
  const [reopened, setReopened] = useState(false);
  const open = reopened || stored === "nema";
  const pathname = usePathname();
  const firstPath = useRef(true);
  const acceptRef = useRef<HTMLButtonElement>(null);

  // Skripte se učitavaju tek kad je privola dana (i pri povratku na stranicu).
  useEffect(() => {
    if (choice === "prihvaceno") {
      loadGoogle();
      loadMeta();
    }
  }, [choice]);

  // „Postavke kolačića” ponovno otvaraju banner.
  useEffect(() => {
    const reopen = () => setReopened(true);
    window.addEventListener(CONSENT_EVENT, reopen);
    return () => window.removeEventListener(CONSENT_EVENT, reopen);
  }, []);

  // Kad se banner otvori iz postavki, fokus ide na prvi gumb.
  useEffect(() => {
    if (reopened) acceptRef.current?.focus();
  }, [reopened]);

  // Meta ne bilježi promjene stranice u aplikaciji sam (GA4 ih bilježi automatski).
  useEffect(() => {
    if (firstPath.current) {
      firstPath.current = false;
      return;
    }
    if (choice === "prihvaceno") window.fbq?.("track", "PageView");
  }, [pathname, choice]);

  // Klikovi na WhatsApp, telefon i e-mail, bilo gdje na stranici.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!a) return;
      const href = a.getAttribute("href") || "";
      if (href.includes("wa.me/")) trackContact("whatsapp");
      else if (href.startsWith("tel:")) trackContact("telefon");
      else if (href.startsWith("mailto:")) trackContact("email");
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  function decide(odluka: ConsentChoice) {
    const before = choice;
    saveConsent(odluka);
    setReopened(false);
    window.dispatchEvent(new Event(CHANGE_EVENT));
    if (odluka === "odbijeno" && before === "prihvaceno") {
      // Povučena privola: obriši kolačiće i ponovno učitaj stranicu bez skripti.
      clearTrackingCookies();
      window.location.reload();
    }
  }

  if (!open) return null;

  return (
    <div className="privola" role="region" aria-label="Privola za kolačiće">
      <div className="privola__inner">
        <p className="privola__text">
          Uz vašu privolu koristimo kolačiće Googlea i Mete za mjerenje posjeta i oglasa. Bez privole stranica radi
          jednako.{" "}
          <Link href="/kolacici" className="privola__link">
            Više o kolačićima
          </Link>
        </p>
        <div className="privola__actions">
          <button ref={acceptRef} type="button" className="privola__btn" onClick={() => decide("prihvaceno")}>
            Prihvaćam
          </button>
          <button type="button" className="privola__btn" onClick={() => decide("odbijeno")}>
            Odbijam
          </button>
        </div>
      </div>
    </div>
  );
}

/** Link koji ponovno otvara banner. Prikazuje se samo kad je mjerenje uključeno. */
export function ConsentSettingsLink({ className }: { className?: string }) {
  return (
    <button
      type="button"
      className={className ?? "linklike"}
      onClick={() => window.dispatchEvent(new Event(CONSENT_EVENT))}
    >
      Postavke kolačića
    </button>
  );
}
