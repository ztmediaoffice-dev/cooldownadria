"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { inquiryToContact, setInquiryDone } from "@/app/admin/actions";
import { hrDate, MODES, type Inquiry, waNumber } from "@/lib/admin/shared";
import { WaButton } from "./Person";

export function InquiryItem({ q }: { q: Inquiry }) {
  const [busy, start] = useTransition();
  const [err, setErr] = useState(false);
  const d = q.data;
  const tel = (d.phone ?? "").replace(/[^\d+]/g, "");
  const wa = waNumber(d.phone ?? "");
  const rows: [string, string | undefined][] = [
    ["Zahtjev", d.type],
    ["Proizvodi", d.products],
    ["Savjet", d.advice === "da" ? "Treba pomoć pri odabiru" : undefined],
    ["Ustanova", [d.org, d.orgType].filter(Boolean).join(", ") || undefined],
    ["Grad", d.city],
    ["E-mail", d.email],
    ["Telefon", d.phone],
    ["Poruka", d.message],
  ];
  return (
    <article className="adm-card" aria-busy={busy}>
      <header>
        <p className="adm-why">{MODES[q.mode] ?? q.mode}, {hrDate(q.created)} {q.created.slice(11, 16)}</p>
        <h2 className="adm-name">{d.name}</h2>
      </header>
      {err ? <p className="adm-err" role="alert">Nema veze. Pokušaj ponovno.</p> : null}
      <dl className="adm-rows">
        {rows.filter((r) => r[1]).map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
      <div className="adm-two">
        {tel ? <a className="adm-btn" href={`tel:${tel}`}>Nazovi</a> : null}
        {wa ? <WaButton className="adm-btn adm-btn--wa" number={wa} text={`Dobar dan, ja sam Milan iz Cooldown Adrije. Hvala na ${q.mode === "narudzba" ? "rezervaciji" : "upitu"}. Kada vam odgovara da se čujemo?`}>WhatsApp</WaButton> : null}
        {d.email ? <a className="adm-btn adm-btn--line" href={`mailto:${encodeURIComponent(d.email).replace("%40", "@")}`}>E-mail</a> : null}
      </div>
      <div className="adm-two">
        <button type="button" className="adm-chip" disabled={busy} onClick={() => start(async () => {
          try {
            setErr(!(await setInquiryDone(q.id, !q.done)).ok);
          } catch {
            setErr(true);
          }
        })}>
          {q.done ? "Vrati u nove" : "Riješeno"}
        </button>
        {q.contact_id ? (
          <Link className="adm-chip" href={`/admin/kontakti/${q.contact_id}`}>Otvori kontakt</Link>
        ) : (
          <form action={inquiryToContact}>
            <input type="hidden" name="id" value={q.id} />
            <button className="adm-chip">Dodaj u kontakte</button>
          </form>
        )}
      </div>
    </article>
  );
}
