"use client";

import { useState, useTransition } from "react";
import { savePhone } from "@/app/admin/actions";
import { validPhone } from "@/lib/admin/shared";

type Item = { id: string; name: string; hint: string };

function Row({ i }: { i: Item }) {
  const [v, setV] = useState("");
  const [state, setState] = useState<"" | "ok" | "err">("");
  const [busy, start] = useTransition();
  const save = () => {
    if (!v.trim() || state === "ok") return;
    if (!validPhone(v)) return setState("err");
    start(async () => {
      try {
        setState((await savePhone(i.id, v, true)).ok ? "ok" : "err");
      } catch {
        setState("err");
      }
    });
  };
  return (
    <li className="adm-num">
      <label>
        <span>
          <b>{i.name}</b> <small>{i.hint}</small>
        </span>
        <input
          type="tel"
          inputMode="tel"
          autoComplete="off"
          placeholder="Telefon"
          value={v}
          aria-invalid={state === "err"}
          onChange={(e) => {
            setV(e.target.value);
            setState("");
          }}
          onBlur={save}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />
      </label>
      <p role="status" className={state === "err" ? "adm-num-err" : "adm-num-ok"}>
        {busy ? "Spremam…" : state === "ok" ? "Spremljeno" : state === "err" ? "Nije spremljeno, provjeri broj" : ""}
      </p>
    </li>
  );
}

/** Unos brojeva redom; svaki se sprema sam kad se prijeđe na sljedeće polje. */
export function PhoneList({ items }: { items: Item[] }) {
  const [list] = useState(items); // red ostaje na mjestu i nakon spremanja
  return (
    <ul className="adm-nums">
      {list.map((i) => (
        <Row key={i.id} i={i} />
      ))}
    </ul>
  );
}
