"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { report, savePhone } from "@/app/admin/actions";
import { DEALS, hrDate, messageFor, REASONS, STAGES, waNumber, type Contact } from "@/lib/admin/shared";

const iso = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const LATER: [string, number][] = [["Sutra", 1], ["Za 3 dana", 3], ["Za tjedan", 7], ["Za mjesec", 30]];

type Panel = "" | "dogovoreno" | "kasnije" | "ne";

/** Jedan klik: na mobitelu otvara aplikaciju, na računalu WhatsApp Web, s gotovom porukom. */
export function WhatsApp({ number, text, onSend }: { number: string; text: string; onSend?: () => void }) {
  const t = encodeURIComponent(text);
  return (
    <a
      className="adm-btn adm-btn--wa"
      href={`https://wa.me/${number}?text=${t}`}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => {
        if (!/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) && navigator.maxTouchPoints < 2) {
          e.preventDefault();
          window.open(`https://web.whatsapp.com/send?phone=${number}&text=${t}`, "_blank", "noopener,noreferrer");
        }
        onSend?.();
      }}
    >
      WhatsApp
    </a>
  );
}

export function ContactCard({ c, single }: { c: Contact; single?: boolean }) {
  const [panel, setPanel] = useState<Panel>("");
  const [result, setResult] = useState(false);
  const [deal, setDeal] = useState("");
  const [date, setDate] = useState("");
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();

  const tel = c.phone.replace(/[^\d+]/g, "");
  const wa = waNumber(c.phone);
  const open = (p: Panel) => {
    setPanel(panel === p ? "" : p);
    setErr("");
    setDeal("");
    setDate("");
  };
  const send = (input: Omit<Parameters<typeof report>[0], "id">) =>
    start(async () => {
      try {
        const r = await report({ id: c.id, ...input });
        if (r.ok) {
          window.dispatchEvent(new CustomEvent("adm-saved", { detail: { eventId: r.eventId, name: c.name } }));
          setPanel("");
          setResult(false);
        } else setErr(r.error ?? "");
      } catch {
        setErr("Nema veze. Pokušaj ponovno.");
      }
    });

  return (
    <article className="adm-card" aria-busy={busy}>
      <header>
        {single ? <h1 className="adm-name">{c.name}</h1> : (
          <h2 className="adm-name"><Link href={`/admin/kontakti/${c.id}`}>{c.name}</Link></h2>
        )}
        <p className="adm-why">{[c.org, c.city, c.about].filter((v, i, a) => v && a.indexOf(v) === i).join(" · ")}</p>
        {c.via ? <p className="adm-why">Preko: {c.via}</p> : null}
        <p className="adm-step">
          {c.next_step || STAGES[c.stage]}
          {c.due ? <span className="adm-date">{hrDate(c.due)}</span> : null}
        </p>
        {c.stage === "odbio" && c.reason ? <p className="adm-why">Razlog: {c.reason}</p> : null}
        {c.round === 0 ? <p className="adm-warn">Ne zovi prije potvrde proizvođača.</p> : null}
        {c.note ? <p className="adm-note">{c.note}</p> : null}
      </header>

      {err ? <p className="adm-err" role="alert">{err}</p> : null}

      {c.round === 0 ? null : tel ? (
        <div className="adm-two">
          {wa ? <WhatsApp number={wa} text={messageFor(c)} onSend={() => send({ kind: "poruka" })} /> : null}
          <a className="adm-btn" href={`tel:${tel}`}>Nazovi</a>
        </div>
      ) : (
        <form
          className="adm-phone"
          action={(f) => start(async () => {
            const r = await savePhone(c.id, String(f.get("phone")));
            setErr(r.ok ? "" : (r.error ?? ""));
          })}
        >
          <input name="phone" type="tel" placeholder="Upiši broj telefona" aria-label={`Telefon: ${c.name}`} required />
          <button className="adm-btn" disabled={busy}>Spremi</button>
        </form>
      )}

      <button
        type="button"
        className="adm-chip adm-result"
        aria-expanded={result}
        onClick={() => {
          setResult(!result);
          setPanel("");
        }}
      >
        Kako je prošlo?
      </button>
      {result ? (
      <div className="adm-four">
        {c.stage === "prikaz" ? (
          <button type="button" className="adm-chip adm-chip--full" disabled={busy} onClick={() => send({ kind: "prikaz_odrzan" })}>Proizvod je pokazan</button>
        ) : null}
        <button type="button" className="adm-chip" aria-expanded={panel === "dogovoreno"} onClick={() => open("dogovoreno")}>Dogovoreno</button>
        <button type="button" className="adm-chip" aria-expanded={panel === "kasnije"} onClick={() => open("kasnije")}>Javiti se kasnije</button>
        <button type="button" className="adm-chip" disabled={busy} onClick={() => send({ kind: "pokusaj" })}>Bez odgovora</button>
        <button type="button" className="adm-chip" aria-expanded={panel === "ne"} onClick={() => open("ne")}>Ne zanima</button>
      </div>
      ) : null}

      {result && panel === "dogovoreno" ? (
        <div className="adm-panel">
          <p className="adm-q">Što ste dogovorili?</p>
          <div className="adm-col">
            {DEALS.map((d) => (
              <button key={d.id} type="button" className="adm-chip" aria-pressed={deal === d.id} onClick={() => setDeal(d.id)}>{d.label}</button>
            ))}
          </div>
          {deal ? (
            <>
              <label>
                {deal === "prikaz" ? "Kada je prikaz?" : "Kada se opet javljaš?"}
                <input type="date" min={iso(0)} value={date} onChange={(e) => setDate(e.target.value)} />
              </label>
              <button type="button" className="adm-btn" disabled={busy || !date} onClick={() => send({ kind: "dogovoreno", deal, date })}>Spremi</button>
            </>
          ) : null}
        </div>
      ) : null}
      {result && panel === "kasnije" ? (
        <div className="adm-panel">
          <p className="adm-q">Kada?</p>
          <div className="adm-four">
            {LATER.map(([l, n]) => (
              <button key={l} type="button" className="adm-chip" disabled={busy} onClick={() => send({ kind: "kasnije", date: iso(n) })}>{l}</button>
            ))}
          </div>
          <label>
            Ili odaberi dan
            <input type="date" min={iso(0)} value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          {date ? <button type="button" className="adm-btn" disabled={busy} onClick={() => send({ kind: "kasnije", date })}>Spremi</button> : null}
        </div>
      ) : null}
      {result && panel === "ne" ? (
        <div className="adm-panel">
          <p className="adm-q">Zašto?</p>
          <div className="adm-four">
            {REASONS.map((r) => (
              <button key={r} type="button" className="adm-chip" disabled={busy} onClick={() => send({ kind: "odbio", reason: r })}>{r}</button>
            ))}
          </div>
        </div>
      ) : null}
    </article>
  );
}
