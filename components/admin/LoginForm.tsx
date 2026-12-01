"use client";

import { useActionState, useState } from "react";
import { forgot, login, setPassword, verifyCode, type FormState } from "@/app/admin/auth-actions";

function Msg({ s }: { s: FormState }) {
  if (s.error) return <p className="adm-err" role="alert">{s.error}</p>;
  if (s.info) return <p className="adm-ok" role="status">{s.info}</p>;
  return null;
}

export function LoginForm({ info }: { info?: string }) {
  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [a, loginAction, p1] = useActionState<FormState, FormData>(login, { info });
  const [b, codeAction, p2] = useActionState<FormState, FormData>(verifyCode, {});
  const [c, forgotAction, p3] = useActionState<FormState, FormData>(forgot, {});

  // Kod se traži dok zadnji odgovor ne kaže da je istekao.
  if (a.step === "code" && !(b.error && b.step !== "code")) {
    return (
      <form action={codeAction} className="adm-form">
        <h1 className="adm-h1">Upiši kod</h1>
        <p className="adm-muted">Poslali smo ti kod od 6 znamenki na e-mail.</p>
        <Msg s={b} />
        <label>
          Kod
          <input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required autoFocus />
        </label>
        <label className="adm-check">
          <input type="checkbox" name="trust" value="da" defaultChecked /> Ovo je moj uređaj, ne traži kod 90 dana
        </label>
        <button className="adm-btn" disabled={p2}>Prijavi se</button>
      </form>
    );
  }
  if (mode === "forgot") {
    return (
      <form action={forgotAction} className="adm-form">
        <h1 className="adm-h1">Nova lozinka</h1>
        <Msg s={c} />
        <label>
          E-mail
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <button className="adm-btn" disabled={p3}>Pošalji poveznicu</button>
        <button type="button" className="adm-link" onClick={() => setMode("login")}>Natrag na prijavu</button>
      </form>
    );
  }
  return (
    <form action={loginAction} className="adm-form">
      <h1 className="adm-h1">Prijava</h1>
      <Msg s={b.error ? b : a} />
      <label>
        E-mail
        <input name="email" type="email" autoComplete="username" required />
      </label>
      <label>
        Lozinka
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      <button className="adm-btn" disabled={p1}>{p1 ? "Provjeravam…" : "Prijavi se"}</button>
      <button type="button" className="adm-link" onClick={() => setMode("forgot")}>Zaboravljena lozinka</button>
    </form>
  );
}

export function PasswordForm() {
  const [s, action, pending] = useActionState<FormState, FormData>(setPassword, {});
  return (
    <form
      action={(f) => {
        // Oznaka je iza #, pa je ne vide ni server ni zapisnici pristupa.
        f.set("token", window.location.hash.slice(1));
        action(f);
      }}
      className="adm-form"
    >
      <h1 className="adm-h1">Postavi lozinku</h1>
      <p className="adm-muted">Najmanje 12 znakova. Najlakše se pamti nekoliko riječi zaredom.</p>
      <Msg s={s} />
      <label>
        Nova lozinka
        <input name="password" type="password" autoComplete="new-password" minLength={12} required />
      </label>
      <label>
        Ponovi lozinku
        <input name="password2" type="password" autoComplete="new-password" minLength={12} required />
      </label>
      <button className="adm-btn" disabled={pending}>Spremi lozinku</button>
    </form>
  );
}
