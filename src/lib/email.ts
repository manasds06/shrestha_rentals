// Sends email through Resend's HTTP API. Nothing is sent unless both settings
// are present, so an unconfigured copy of the app can never email a tenant.
export type Email = { to: string; replyTo: string; subject: string; text: string; idempotencyKey: string };

function emailSettings() {
  const { RESEND_API_KEY: apiKey, RENT_EMAIL_FROM: from } = process.env;
  return apiKey && from ? { apiKey, from } : null;
}

export const emailConfigured = () => emailSettings() !== null;

export async function sendEmail(email: Email): Promise<{ error?: string }> {
  const settings = emailSettings();
  if (!settings) return { error: "Email is not set up, so nothing was sent." };

  try {
    // RESEND_API_URL points local work and tests at a stand-in server
    const response = await fetch(`${process.env.RESEND_API_URL || "https://api.resend.com"}/emails`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${settings.apiKey}`,
        "Content-Type": "application/json",
        "User-Agent": "rental-app/1.0",
        // Resend sends one email per key in 24 hours, so a retry is safe
        "Idempotency-Key": email.idempotencyKey,
      },
      body: JSON.stringify({
        from: settings.from,
        to: [email.to],
        reply_to: email.replyTo,
        subject: email.subject,
        text: email.text,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (response.ok) return {};
    console.error(`Resend refused an email: HTTP ${response.status}`);
    return { error: `The email service refused the reminder (error ${response.status}).` };
  } catch {
    return { error: "The email service could not be reached. Please try again." };
  }
}
