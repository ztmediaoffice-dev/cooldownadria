import "server-only";

/** E-mail panela (kod za prijavu, nova lozinka). U razvoju bez ključa ispisuje tekst u konzolu. */
export async function sendMail(to: string, subject: string, text: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (process.env.NODE_ENV !== "production") {
      console.log(`[admin mail] ${to}: ${subject}\n${text}`);
      return true;
    }
    console.error("[admin] RESEND_API_KEY nije postavljen");
    return false;
  }
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.UPIT_FROM ?? "Cooldown Adria <web@cooldownadria.com>",
        to: [to],
        subject,
        text,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) console.error("[admin] Resend greška", r.status);
    return r.ok;
  } catch {
    console.error("[admin] e-mail nije poslan");
    return false;
  }
}
