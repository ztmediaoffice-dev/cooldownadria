"use client";

import { useActionState, useState } from "react";
import { sendCode, verifyCode, type FormState } from "@/app/admin/auth-actions";

function CodeForm({ email, onBack }: { email: string; onBack: (msg: string) => void }) {
  const [s, action, pending] = useActionState<FormState, FormData>(async (prev, f) => {
    const r = await verifyCode(prev, f);
    if (r.error && r.step !== "code") onBack(r.error);
    return r;
  }, {});
  return (
    <form action={action} className="adm-form">
      <h1 className="adm-h1">Upiši kod</h1>
      <p className="adm-muted">Poslali smo kod od 6 znamenki na {email}. Ako ga nema, pogledaj neželjenu poštu.</p>
      {s.error ? <p className="adm-err" role="alert">{s.error}</p> : null}
      <label>
        Kod
        <input
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={7}
          required
          autoFocus
          onChange={(e) => {
            // Šesta znamenka šalje obrazac, bez dodatnog klika.
            if (!pending && e.target.value.replace(/\D/g, "").length === 6) e.target.form?.requestSubmit();
          }}
        />
      </label>
      <button className="adm-btn" disabled={pending}>{pending ? "Provjeravam…" : "Uđi"}</button>
      <button type="button" className="adm-link" onClick={() => onBack("")}>Pošalji novi kod</button>
    </form>
  );
}

export function LoginForm() {
  const [code, setCode] = useState(false);
  const [email, setEmail] = useState("");
  const [back, setBack] = useState<string | null>(null);
  const [s, action, pending] = useActionState<FormState, FormData>(async (prev, f) => {
    setBack(null);
    const r = await sendCode(prev, f);
    if (r.step === "code") setCode(true);
    return r;
  }, {});
  if (code) {
    return (
      <CodeForm
        email={email}
        onBack={(m) => {
          setBack(m);
          setCode(false);
        }}
      />
    );
  }
  const err = back ?? s.error;
  return (
    <form action={action} className="adm-form">
      <h1 className="adm-h1">Prijava</h1>
      <p className="adm-muted">Upiši svoj e-mail i potvrdi ga kodom. Nakon toga ostaješ trajno prijavljen.</p>
      {err ? <p className="adm-err" role="alert">{err}</p> : null}
      <label>
        E-mail
        <input name="email" type="email" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <button className="adm-btn" disabled={pending}>{pending ? "Šaljem…" : "Pošalji kod"}</button>
    </form>
  );
}
