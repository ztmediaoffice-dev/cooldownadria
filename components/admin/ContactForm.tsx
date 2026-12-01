"use client";

import { startTransition, useActionState } from "react";
import { saveContact } from "@/app/admin/actions";
import { CHANNELS, ROLES, ROUNDS, type Contact } from "@/lib/admin/shared";

export function ContactForm({ c }: { c?: Contact }) {
  const [s, action, pending] = useActionState(saveContact, {} as { error?: string; saved?: boolean });
  return (
    <form
      className="adm-form"
      onSubmit={(e) => {
        // Ručno slanje: React bi nakon akcije vratio polja na početne vrijednosti i kad spremanje ne uspije.
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        startTransition(() => action(f));
      }}
    >
      {c ? <input type="hidden" name="id" value={c.id} /> : null}
      <label>Ime i prezime<input name="name" defaultValue={c?.name} maxLength={120} required /></label>
      <label>Telefon<input name="phone" type="tel" defaultValue={c?.phone} maxLength={40} /></label>
      <label>E-mail<input name="email" type="email" defaultValue={c?.email} maxLength={120} /></label>
      <label>Klub, ordinacija ili tvrtka<input name="org" defaultValue={c?.org} maxLength={200} /></label>
      <label>Grad<input name="city" defaultValue={c?.city} maxLength={80} /></label>
      <label>Opis<input name="about" defaultValue={c?.about} maxLength={500} /></label>
      <label>Preko koga<input name="via" defaultValue={c?.via} maxLength={200} /></label>
      <label>
        Područje
        <select name="channel" defaultValue={c?.channel ?? "Fizioterapija"}>
          {CHANNELS.map((v) => <option key={v}>{v}</option>)}
        </select>
      </label>
      <label>
        Uloga
        <select name="role" defaultValue={c?.role ?? ""}>
          <option value="">Ne znam</option>
          {ROLES.map((v) => <option key={v}>{v}</option>)}
        </select>
      </label>
      <label>
        Kada dolazi na red
        <select name="round" defaultValue={String(c?.round ?? 1)}>
          {[1, 2, 3, 4, 5, 0].map((r) => <option key={r} value={r}>{ROUNDS[r]}</option>)}
        </select>
      </label>
      <label>
        Obraćanje
        <select name="tone" defaultValue={c?.tone ?? "ti"}>
          <option value="ti">ti</option>
          <option value="vi">Vi</option>
        </select>
      </label>
      <label>Pozdrav u porukama<input name="greet" defaultValue={c?.greet} maxLength={80} placeholder="npr. Bok Ivane" /></label>
      <label>WhatsApp poruka (prva)<textarea name="message" rows={7} defaultValue={c?.message} maxLength={1500} placeholder="Prazno: složit će se sama" /></label>
      <label>Bilješka<textarea name="note" rows={4} defaultValue={c?.note} maxLength={2000} /></label>
      {s.error ? <p className="adm-err" role="alert">{s.error}</p> : null}
      {s.saved && !pending ? <p className="adm-ok" role="status">Spremljeno.</p> : null}
      <button className="adm-btn" disabled={pending}>Spremi</button>
    </form>
  );
}
