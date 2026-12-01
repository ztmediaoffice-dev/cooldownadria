"use client";

import { CalendarClock, Camera, Check, ImagePlus, Phone, PhoneMissed, Settings2, ThumbsDown } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { report, saveMessage, savePhone, savePhoto } from "@/app/admin/actions";
import { DEALS, hrDate, messageFor, REASONS, STAGES, waNumber, type Contact } from "@/lib/admin/shared";
import { Avatar, WaIcon } from "./bits";

export type Outcome = Omit<Parameters<typeof report>[0], "id">;

const iso = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const LATER: [string, number][] = [["Sutra", 1], ["Za 3 dana", 3], ["Za tjedan", 7], ["Za mjesec", 30]];

const mobile = () => /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || navigator.maxTouchPoints > 1;
export const waLink = (number: string, text: string) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
/** Na računalu preskače međustranicu wa.me i otvara WhatsApp Web u istoj kartici. */
export function openWhatsApp(number: string, text: string) {
  const url = mobile() ? waLink(number, text) : `https://web.whatsapp.com/send?phone=${number}&text=${encodeURIComponent(text)}`;
  window.open(url, "_blank", "noopener,noreferrer");
}
/** Jedan klik: na mobitelu aplikacija, na računalu WhatsApp Web, s gotovom porukom. */
export function WaButton({ number, text, onSend, className, label, children }: {
  number: string; text: string; onSend?: () => void; className: string; label?: string; children: React.ReactNode;
}) {
  return (
    <a
      className={className}
      href={waLink(number, text)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      onClick={(e) => {
        if (!mobile()) {
          e.preventDefault();
          openWhatsApp(number, text);
        }
        onSend?.();
      }}
    >
      {children}
    </a>
  );
}

async function shrink(file: Blob): Promise<string> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const s = Math.min(bmp.width, bmp.height);
  const cv = document.createElement("canvas");
  cv.width = cv.height = 256;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, 256, 256);
  // Gornji dio portreta: lice je rijetko u samoj sredini visoke slike.
  g.drawImage(bmp, (bmp.width - s) / 2, Math.max(0, (bmp.height - s) * 0.25), s, s, 0, 0, 256, 256);
  return cv.toDataURL("image/jpeg", 0.82);
}

export function Person({ c, onOutcome, onPhone, focusPhone }: {
  c: Contact;
  onOutcome?: (o: Outcome) => void;
  onPhone?: () => void;
  focusPhone?: boolean;
}) {
  const [open, setOpen] = useState<"" | "dogovoreno" | "kasnije" | "ne">("");
  const [deal, setDeal] = useState("");
  const [date, setDate] = useState("");
  const [msg, setMsg] = useState(messageFor(c));
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();

  const tel = c.phone.replace(/[^\d+]/g, "");
  const wa = waNumber(c.phone);
  const locked = c.round === 0;
  const toggle = (p: typeof open) => {
    setOpen(open === p ? "" : p);
    setDeal("");
    setDate("");
  };
  const send = (o: Outcome) => {
    setOpen("");
    if (onOutcome) return onOutcome(o);
    start(async () => {
      try {
        const r = await report({ id: c.id, ...o });
        if (r.ok) window.dispatchEvent(new CustomEvent("adm-saved", { detail: { eventId: r.eventId, name: c.name } }));
        else setErr(r.error ?? "");
      } catch {
        setErr("Nema veze. Pokušaj ponovno.");
      }
    });
  };

  const photo = (f: Blob) =>
    start(async () => {
      try {
        const r = await savePhoto(c.id, await shrink(f));
        setErr(r.ok ? "" : (r.error ?? ""));
      } catch {
        setErr("Slika nije spremljena. Pokušaj s drugom.");
      }
    });
  // Kopirana slika (Ctrl+V) postaje slika otvorene osobe.
  useEffect(() => {
    const on = (e: ClipboardEvent) => {
      const f = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith("image/"))?.getAsFile();
      if (!f) return;
      e.preventDefault();
      photo(f);
    };
    window.addEventListener("paste", on);
    return () => window.removeEventListener("paste", on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c.id]);

  return (
    <article className="pp" aria-busy={busy}>
      <header className="pp-head">
        <label className="pp-photo" title="Dodaj sliku">
          <Avatar c={c} size={88} />
          <span className="pp-cam"><Camera size={16} aria-hidden="true" /></span>
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label={`Dodaj sliku: ${c.name}`}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) photo(f);
            }}
          />
        </label>
        <div className="pp-id">
          <h2 className="pp-name">{c.name}</h2>
          <p className="pp-why">{[c.org, c.city, c.about].filter((v, i, a) => v && a.indexOf(v) === i).join(" · ")}</p>
          {c.via ? <p className="pp-why">Preko: {c.via}</p> : null}
          {c.photo_v ? null : (
            <a
              className="pp-find"
              href={`https://www.google.com/search?udm=2&q=${encodeURIComponent([c.name.replace(/[()]/g, ""), c.org || c.city || c.area].filter(Boolean).join(" "))}`}
              target="_blank"
              rel="noopener noreferrer"
              title="Kopiraj sliku pa se vrati i pritisni Ctrl+V"
            >
              <ImagePlus size={16} aria-hidden="true" /> Nađi sliku
            </a>
          )}
        </div>
        <Link href={`/admin/kontakti/${c.id}`} className="ib" aria-label="Podaci i bilješka" title="Podaci i bilješka"><Settings2 size={20} /></Link>
      </header>
      <p className="pp-step">
        <b>{STAGES[c.stage]}</b>
        {c.next_step ? <span>{c.next_step}</span> : null}
        {c.due ? <span className="pp-due">{hrDate(c.due)}</span> : null}
      </p>
      {c.stage === "odbio" && c.reason ? <p className="pp-why">Razlog: {c.reason}</p> : null}
      {c.note ? <p className="adm-note">{c.note}</p> : null}
      {locked ? <p className="adm-warn">Ne zovi prije potvrde proizvođača.</p> : null}
      {err ? <p className="adm-err" role="alert">{err}</p> : null}

      {locked ? null : (
        <>
          <label className="pp-msg">
            <span className="sr-only">Poruka za WhatsApp</span>
            <textarea
              value={msg}
              rows={6}
              onChange={(e) => setMsg(e.target.value)}
              onBlur={() => {
                if (c.stage === "novo" && msg.trim() && msg !== messageFor(c)) start(async () => {
                  try {
                    const r = await saveMessage(c.id, msg);
                    if (!r.ok) setErr(r.error ?? "");
                  } catch {
                    setErr("Poruka nije spremljena.");
                  }
                });
              }}
            />
          </label>
          {tel ? (
            <div className="pp-two">
              {wa ? (
                <WaButton number={wa} text={msg} onSend={() => send({ kind: "poruka" })} className="bb bb--wa"><WaIcon /> WhatsApp</WaButton>
              ) : null}
              <a className="bb" href={`tel:${tel}`}><Phone size={21} aria-hidden="true" /> Nazovi</a>
            </div>
          ) : (
            <form
              className="pp-phone"
              onSubmit={(e) => {
                e.preventDefault();
                const v = String(new FormData(e.currentTarget).get("phone"));
                start(async () => {
                  try {
                    const r = await savePhone(c.id, v);
                    setErr(r.ok ? "" : (r.error ?? ""));
                    if (r.ok) onPhone?.();
                  } catch {
                    setErr("Nema veze. Pokušaj ponovno.");
                  }
                });
              }}
            >
              <input name="phone" type="tel" inputMode="tel" autoComplete="off" placeholder="Upiši broj telefona" aria-label={`Telefon: ${c.name}`} autoFocus={focusPhone} required />
              <button className="bb" disabled={busy}>Spremi</button>
            </form>
          )}

          <h3 className="pp-ask">Kako je prošlo?</h3>
          <div className="pp-out">
            {c.stage === "prikaz" ? (
              <button type="button" className="oc oc--full" disabled={busy} onClick={() => send({ kind: "prikaz_odrzan" })}><Check size={20} aria-hidden="true" /> Proizvod je pokazan</button>
            ) : null}
            <button type="button" className="oc" data-k="da" aria-expanded={open === "dogovoreno"} onClick={() => toggle("dogovoreno")}><Check size={20} aria-hidden="true" /> Dogovoreno</button>
            <button type="button" className="oc" aria-expanded={open === "kasnije"} onClick={() => toggle("kasnije")}><CalendarClock size={20} aria-hidden="true" /> Kasnije</button>
            <button type="button" className="oc" disabled={busy} onClick={() => send({ kind: "pokusaj" })}><PhoneMissed size={20} aria-hidden="true" /> Bez odgovora</button>
            <button type="button" className="oc" aria-expanded={open === "ne"} onClick={() => toggle("ne")}><ThumbsDown size={20} aria-hidden="true" /> Ne zanima</button>
          </div>
          {open === "dogovoreno" ? (
            <div className="pp-more">
              <div className="chips">
                {DEALS.map((d) => (
                  <button key={d.id} type="button" className="ch" aria-pressed={deal === d.id} onClick={() => setDeal(d.id)}>{d.label}</button>
                ))}
              </div>
              {deal ? (
                <div className="pp-date">
                  <label>
                    {deal === "prikaz" ? "Kada je prikaz?" : "Kada se opet javljaš?"}
                    <input type="date" min={iso(0)} value={date} onChange={(e) => setDate(e.target.value)} />
                  </label>
                  <button type="button" className="bb" disabled={busy || !date} onClick={() => send({ kind: "dogovoreno", deal, date })}>Spremi</button>
                </div>
              ) : null}
            </div>
          ) : null}
          {open === "kasnije" ? (
            <div className="pp-more">
              <div className="chips">
                {LATER.map(([l, n]) => (
                  <button key={l} type="button" className="ch" disabled={busy} onClick={() => send({ kind: "kasnije", date: iso(n) })}>{l}</button>
                ))}
              </div>
              <div className="pp-date">
                <label>
                  Ili odaberi dan
                  <input type="date" min={iso(0)} value={date} onChange={(e) => setDate(e.target.value)} />
                </label>
                <button type="button" className="bb" disabled={busy || !date} onClick={() => send({ kind: "kasnije", date })}>Spremi</button>
              </div>
            </div>
          ) : null}
          {open === "ne" ? (
            <div className="pp-more">
              <div className="chips">
                {REASONS.map((r) => (
                  <button key={r} type="button" className="ch" disabled={busy} onClick={() => send({ kind: "odbio", reason: r })}>{r}</button>
                ))}
              </div>
            </div>
          ) : null}
        </>
      )}
      {c.photo_v && c.photo_credit ? <p className="pp-credit">Foto: {c.photo_credit}</p> : null}
    </article>
  );
}
