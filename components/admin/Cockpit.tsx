"use client";

import { Hash, Inbox, Menu, Phone, Plus, Search, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useOptimistic, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { report } from "@/app/admin/actions";
import type { Goals } from "@/lib/admin/data";
import { addDays, GROUPS, groupOf, hrDate, messageFor, STAGES, waNumber, type Contact } from "@/lib/admin/shared";
import { Avatar, ICONS, Ring, WaIcon } from "./bits";
import { openWhatsApp, Person, WaButton, type Outcome } from "./Person";

const norm = (s: string) => s.toLowerCase().replace(/đ/g, "d").normalize("NFD").replace(/[̀-ͯ]/g, "");
const WIDE = "(min-width: 1000px)";
const useWide = () =>
  useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(WIDE);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(WIDE).matches,
    () => false,
  );

const isNew = (c: Contact) => c.stage === "novo" && !c.due && c.round > 0;
const byQueue = (a: Contact, b: Contact) =>
  Number(!a.phone) - Number(!b.phone) || a.round - b.round || a.sort - b.sort || a.name.localeCompare(b.name, "hr");

export function Cockpit({ items, today, goals, inquiries }: { items: Contact[]; today: string; goals: Goals; inquiries: number }) {
  const [group, setGroup] = useState("danas");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [typeNum, setTypeNum] = useState(false);
  const [err, setErr] = useState("");
  const [, start] = useTransition();
  const [all, patch] = useOptimistic(items, (s: Contact[], p: Partial<Contact> & { id: string }) =>
    s.map((c) => (c.id === p.id ? { ...c, ...p } : c)),
  );
  const wide = useWide();
  const dlg = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);

  const due = useMemo(
    () => all.filter((c) => c.round > 0 && c.due && c.due <= today && c.stage !== "odbio").sort((a, b) => a.due!.localeCompare(b.due!) || byQueue(a, b)),
    [all, today],
  );
  const queue = useMemo(() => [...due, ...all.filter(isNew).sort(byQueue)].slice(0, Math.max(6, due.length)), [all, due]);
  const soon = useMemo(
    () => all.filter((c) => c.round > 0 && c.due && c.due > today && c.due <= addDays(today, 7) && c.stage !== "odbio").sort((a, b) => a.due!.localeCompare(b.due!)),
    [all, today],
  );
  const words = norm(q).split(/\s+/).filter(Boolean);
  const list = useMemo(() => {
    if (words.length)
      return all.filter((c) => {
        const t = norm(`${c.name} ${c.org} ${c.city} ${c.channel} ${c.area} ${c.about} ${c.via} ${c.phone}`);
        return words.every((w) => t.includes(w));
      });
    if (group === "danas") return queue;
    const rank = (c: Contact) => (c.stage === "odbio" ? 3 : c.due && c.due <= today ? 0 : isNew(c) ? 1 : 2);
    return all.filter((c) => groupOf(c) === group).sort((a, b) => rank(a) - rank(b) || byQueue(a, b));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, group, queue, q, today]);

  const full = group === "danas" && !words.length ? [...list, ...soon] : list;
  // Na računalu je desno uvijek netko iz popisa koji se vidi (i nakon pretrage); na mobitelu samo otvorena osoba.
  const cur = wide ? (full.find((c) => c.id === sel) ?? full[0]) : all.find((c) => c.id === sel);
  const missing = all.filter((c) => !c.phone && c.round > 0).length;

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (sheet && !wide && !d.open) d.showModal();
    if ((!sheet || wide) && d.open) d.close();
  }, [sheet, wide]);

  const pick = (id: string, num = false) => {
    setSel(id);
    setTypeNum(num);
    if (!wide) setSheet(true);
  };
  const after = (id: string) => {
    const i = full.findIndex((c) => c.id === id);
    return full[i + 1]?.id ?? full.find((c) => c.id !== id)?.id ?? null;
  };
  const outcome = (c: Contact, o: Outcome) => {
    const next = after(c.id);
    setErr("");
    if (wide) setSel(next);
    else setSheet(false);
    start(async () => {
      const stage =
        o.kind === "poruka" ? (c.stage === "novo" ? "poruka" : c.stage)
        : o.kind === "kasnije" ? (["novo", "poruka", "odbio"].includes(c.stage) ? "kontaktiran" : c.stage)
        : o.kind === "dogovoreno" ? (o.deal ?? c.stage)
        : o.kind === "prikaz_odrzan" || o.kind === "odbio" ? o.kind
        : c.stage;
      const wait = o.kind === "poruka" && c.stage === "prikaz" ? c.due : addDays(today, o.kind === "pokusaj" ? 2 : 3);
      patch({ id: c.id, stage, due: o.kind === "odbio" ? null : (o.date ?? wait) });
      try {
        const r = await report({ id: c.id, ...o });
        if (r.ok) window.dispatchEvent(new CustomEvent("adm-saved", { detail: { eventId: r.eventId, name: c.name } }));
        else setErr(r.error ?? "Nije spremljeno.");
      } catch {
        setErr(`Nema veze, nije spremljeno: ${c.name}`);
      }
    });
  };

  // Kartica ostavljena otvorena preko ponoći dobiva današnji popis čim se opet pogleda.
  const router = useRouter();
  useEffect(() => {
    const on = () => {
      const now = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zagreb" }).format(new Date());
      if (document.visibilityState === "visible" && now !== today) router.refresh();
    };
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, [today, router]);

  // Tipkovnica na računalu: ↑ ↓ osoba, W WhatsApp, N poziv, / pretraga.
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keys.current = (e) => {
      const t = e.target as HTMLElement;
      const typing = t.closest("input, textarea, select");
      if (e.key === "Escape" && t === search.current) {
        setQ("");
        search.current?.blur();
      }
      if (!wide || typing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "/") {
        e.preventDefault();
        search.current?.focus();
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const i = full.findIndex((c) => c.id === cur?.id);
        const n = full[Math.min(full.length - 1, Math.max(0, i + (e.key === "ArrowDown" ? 1 : -1)))];
        if (n) {
          setSel(n.id);
          document.getElementById(`k-${n.id}`)?.scrollIntoView({ block: "nearest" });
        }
      }
      if (!cur || cur.round === 0 || e.repeat) return;
      const wa = waNumber(cur.phone);
      if (e.key.toLowerCase() === "w" && wa) {
        openWhatsApp(wa, document.querySelector<HTMLTextAreaElement>(".pp-msg textarea")?.value || messageFor(cur));
        outcome(cur, { kind: "poruka" });
      }
      if (e.key.toLowerCase() === "n" && cur.phone) window.location.href = `tel:${cur.phone.replace(/[^\d+]/g, "")}`;
    };
  });
  useEffect(() => {
    const on = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  const tiles = GROUPS.map((g) => {
    const m = g.id === "danas" ? queue : all.filter((c) => groupOf(c) === g.id);
    const reached = m.filter((c) => c.stage !== "novo").length;
    return { ...g, n: m.length, part: g.id === "danas" || !m.length ? 0 : reached / m.length };
  }).filter((t) => t.n > 0 || t.id === "danas");
  const title = words.length ? "Rezultati" : (GROUPS.find((g) => g.id === group)?.label ?? "");

  const person = cur ? (
    <Person
      key={`${cur.id}-${cur.stage}`}
      c={cur}
      today={today}
      focusPhone={!wide && sheet && typeNum}
      onOutcome={(o) => outcome(cur, o)}
      onPhone={() => {
        // Brz unos: nakon spremanja na računalu ide na sljedećeg bez broja.
        if (!wide) return;
        const i = full.findIndex((c) => c.id === cur.id);
        const n = full.slice(i + 1).find((c) => !c.phone && c.round > 0);
        if (n) {
          setSel(n.id);
          requestAnimationFrame(() => setTimeout(() => document.querySelector<HTMLInputElement>(".pp-phone input")?.focus(), 0));
        }
      }}
    />
  ) : null;

  const row = (c: Contact) => {
    const wa = waNumber(c.phone);
    const hint = [c.org, c.city].filter(Boolean).join(", ") || c.about || c.channel;
    return (
      <li key={c.id} id={`k-${c.id}`} className="rw" data-on={(wide && cur?.id === c.id) || undefined} data-off={c.stage === "odbio" || undefined}>
        <button type="button" className="rw-main" onClick={() => pick(c.id)}>
          <Avatar c={c} />
          <span className="rw-t">
            <b>{c.name}</b>
            <small>{isNew(c) || c.round === 0 ? hint : `${c.stage === "novo" ? "Bez odgovora" : STAGES[c.stage]}${c.due ? ` · ${hrDate(c.due)}` : ""}`}</small>
          </span>
        </button>
        {c.round === 0 ? null : c.phone ? (
          <span className="rw-act">
            {wa ? (
              <WaButton number={wa} text={messageFor(c)} onSend={() => outcome(c, { kind: "poruka" })} className="ab ab--wa" label={`WhatsApp: ${c.name}`}><WaIcon /></WaButton>
            ) : null}
            <a className="ab" href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} aria-label={`Nazovi: ${c.name}`}><Phone size={20} /></a>
          </span>
        ) : (
          <button type="button" className="ab ab--no" onClick={() => {
            pick(c.id, true);
            if (wide) setTimeout(() => document.querySelector<HTMLInputElement>(".pp-phone input")?.focus(), 0);
          }} aria-label={`Upiši broj: ${c.name}`}>
            <Plus size={16} aria-hidden="true" /> Broj
          </button>
        )}
      </li>
    );
  };

  return (
    <div className="ck">
      <aside className="ck-rail">
        <div className="ck-top">
          <Image src="/logo-bijeli.svg" alt="Cooldown Adria" width={74} height={38} priority />
          <nav className="ck-nav" aria-label="Panel">
            <Link href="/admin/upiti" className="ib ib--ink" aria-label={inquiries ? `Upiti s weba, novih: ${inquiries}` : "Upiti s weba"} title="Upiti s weba">
              <Inbox size={22} />
              {inquiries ? <span className="dot">{inquiries}</span> : null}
            </Link>
            <Link href="/admin/kontakti/novi" className="ib ib--ink" aria-label="Novi kontakt" title="Novi kontakt"><Plus size={22} /></Link>
            <Link href="/admin/postavke" className="ib ib--ink" aria-label="Više" title="Više"><Menu size={22} /></Link>
          </nav>
        </div>
        <div className="ck-goals">
          <Ring n={goals.kontakti} of={30} label="Razgovori" />
          <Ring n={goals.prikazi} of={10} label="Prikazi" />
          <Ring n={goals.narudzbe} of={5} label="Narudžbe" />
        </div>
        <div className="ck-tiles" role="group" aria-label="Skupine">
          {tiles.map((t) => {
            const I = ICONS[t.id];
            return (
              <button
                key={t.id}
                type="button"
                className="tl"
                aria-pressed={group === t.id && !words.length}
                onClick={() => {
                  setGroup(t.id);
                  setQ("");
                  setSel(null);
                }}
              >
                <I size={24} strokeWidth={1.75} aria-hidden="true" />
                <span className="tl-l">{t.label.replace("terapeuti", "­terapeuti")}</span>
                <span className="tl-n">{t.n}</span>
                <span className="tl-bar" aria-hidden="true"><i style={{ transform: `scaleX(${t.part})` }} /></span>
              </button>
            );
          })}
        </div>
      </aside>

      <section className="ck-list" aria-label={title}>
        <div className="ck-find">
          <Search size={20} aria-hidden="true" />
          <input ref={search} type="search" placeholder="Traži ime, grad ili klub" aria-label="Traži" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="ck-h">
          <h1>{title} <span>{list.length}</span></h1>
          {missing > 0 ? <Link href="/admin/brojevi" className="ck-miss"><Hash size={16} aria-hidden="true" /> Upiši brojeve ({missing})</Link> : null}
        </div>
        {err ? <p className="adm-err" role="alert">{err}</p> : null}
        {list.length === 0 ? <p className="adm-empty">{words.length ? "Nema rezultata." : "Za sada je sve riješeno."}</p> : null}
        <ul className="ck-ul" key={words.length ? "q" : group}>{list.map(row)}</ul>
        {group === "danas" && !words.length && soon.length ? (
          <>
            <h2 className="ck-soon">Sljedećih 7 dana</h2>
            <ul className="ck-ul ck-ul--soon">{soon.map(row)}</ul>
          </>
        ) : null}
      </section>

      {wide ? (
        <section className="ck-person" aria-label="Osoba">
          {person ?? <p className="adm-empty">Odaberi osobu.</p>}
          <p className="ck-keys"><kbd>↑</kbd><kbd>↓</kbd> osoba <kbd>W</kbd> WhatsApp <kbd>N</kbd> poziv <kbd>/</kbd> traži</p>
        </section>
      ) : (
        <dialog
          ref={dlg}
          className="sh"
          aria-label={cur?.name}
          onClose={() => setSheet(false)}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSheet(false);
          }}
        >
          <div className="sh-in">
            <button type="button" className="ib sh-x" onClick={() => setSheet(false)} aria-label="Zatvori"><X size={22} /></button>
            {sheet ? person : null}
          </div>
        </dialog>
      )}
    </div>
  );
}
