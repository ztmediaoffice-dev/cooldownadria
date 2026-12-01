"use client";

import { useEffect, useState, useTransition } from "react";
import { undo } from "@/app/admin/actions";

type Saved = { eventId: string; name: string };

/** Potvrda i poništavanje. Stoji u layoutu, pa ostaje i kad riješena kartica nestane s lista Danas. */
export function SavedToast() {
  const [s, setS] = useState<Saved | null>(null);
  const [text, setText] = useState("");
  const [busy, start] = useTransition();
  useEffect(() => {
    const on = (e: Event) => {
      setS((e as CustomEvent<Saved>).detail);
      setText("");
    };
    window.addEventListener("adm-saved", on);
    return () => window.removeEventListener("adm-saved", on);
  }, []);
  useEffect(() => {
    if (!s) return;
    const t = setTimeout(() => setS(null), 15000);
    return () => clearTimeout(t);
  }, [s, text]);
  return (
    <div role="status" className="adm-toast-wrap">
      {s ? (
        <div className="adm-toast">
          <span>{text || `Spremljeno: ${s.name}`}</span>
          {text ? null : (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                start(async () => {
                  try {
                    const r = await undo(s.eventId);
                    setText(r.ok ? "Poništeno." : "Nije poništeno.");
                  } catch {
                    setText("Nema veze, nije poništeno.");
                  }
                })
              }
            >
              Poništi
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}
