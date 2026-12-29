import "server-only";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

export type Email = { to: string; subject: string; text: string; html: string };

/** False only in production without RESEND_API_KEY and a public address: there is no way to deliver a link. */
export const canSendEmail = () => env().NODE_ENV !== "production" || Boolean(env().RESEND_API_KEY && appUrl());

/**
 * The public address used in emailed links. It comes from configuration, never from the request's
 * Host header: an attacker can fake that header and have the link point to their own site.
 */
export function appUrl(): string | undefined {
  const { APP_URL, VERCEL_PROJECT_PRODUCTION_URL, NODE_ENV } = env();
  if (APP_URL) return APP_URL.replace(/\/+$/, "");
  if (VERCEL_PROJECT_PRODUCTION_URL) return `https://${VERCEL_PROJECT_PRODUCTION_URL}`;
  return NODE_ENV === "production" ? undefined : "http://localhost:3000";
}

/** Sends through Resend. In development without a key, the email is printed in the terminal instead. */
export async function sendEmail(email: Email): Promise<void> {
  const { RESEND_API_KEY, EMAIL_FROM, NODE_ENV } = env();
  if (!RESEND_API_KEY) {
    // Never log the text in production: it holds a working reset link.
    if (NODE_ENV === "production") throw new Error("RESEND_API_KEY is not set");
    logger.info("email.dev", { to: email.to, subject: email.subject, text: email.text });
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: EMAIL_FROM, ...email }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Resend answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
}
