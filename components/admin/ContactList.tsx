"use client";

import Link from "next/link";
import { useState } from "react";
import { ROUNDS, STAGES } from "@/lib/admin/shared";

type Item = {
  id: string; name: string; org: string; city: string; channel: string; stage: string; round: number; about: string; phone: boolean;
};
const norm = (s: string) => s.toLowerCase().replace(/đ/g, "d").normalize("NFD").replace(/[̀-ͯ]/g, "");
const ORDER = [1, 2, 3, 4, 5, 0];

export function ContactList({ items }: { items: Item[] }) {
  const [q, setQ] = useState("");
  const missing = items.filter((i) => !i.phone && i.round > 0).length;
  const words = norm(q).split(/\s+/).filter(Boolean);
  const hit = items.filter((i) => {
    const t = norm(`${i.name} ${i.org} ${i.city} ${i.channel} ${i.about}`);
    return words.every((w) => t.includes(w));
  });
  return (
    <>
      <div className="adm-top">
        <h1 className="adm-h1">Kontakti</h1>
        <Link href="/admin/kontakti/novi" className="adm-btn adm-btn--small">Dodaj</Link>
      </div>
      <input
        className="adm-search"
        type="search"
        placeholder="Traži ime, grad ili klub"
        aria-label="Traži kontakte"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {missing > 0 && !q ? (
        <Link href="/admin/brojevi" className="adm-alert adm-alert--top">
          Upiši brojeve ({missing})<span aria-hidden="true">›</span>
        </Link>
      ) : null}
      {hit.length === 0 ? <p className="adm-empty">Nema kontakata.</p> : null}
      {ORDER.map((r) => {
        const g = hit.filter((i) => i.round === r);
        return g.length ? (
          <section key={r}>
            <h2 className="adm-h2">{ROUNDS[r]}</h2>
            <ul className="adm-list">
              {g.map((i) => (
                <li key={i.id}>
                  <Link href={`/admin/kontakti/${i.id}`}>
                    <span>
                      <b>{i.name}</b>
                      <small>{[i.org, i.city].filter(Boolean).join(", ") || i.about || i.channel}</small>
                    </span>
                    <span className="adm-tag">{i.stage === "novo" && !i.phone ? "Nema broja" : STAGES[i.stage]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null;
      })}
    </>
  );
}
