import "server-only";
import { logger } from "@/lib/logger";
import { getDb } from "@/server/db";
import { appUrl, sendEmail } from "@/server/email";
import { RESET_TTL_MINUTES, passwordResetStore } from "./password-reset";
import { userRepository } from "./user-repository";

/** Emails a reset link if the account exists. Never throws: it runs after the response was sent. */
export async function sendResetEmail(email: string): Promise<void> {
  try {
    const user = await userRepository.findCredentials(email);
    if (!user) return;
    const resets = passwordResetStore(await getDb());
    const token = await resets.issue(user.id);
    if (!token) return;
    const link = `${appUrl()}/reset-password?token=${token}`;
    try {
      await sendEmail({
        to: email,
        subject: "Reset your PostPilot password",
        text: `Someone asked to reset the password for your PostPilot account.\n\nChoose a new password: ${link}\n\nThe link works once and expires in ${RESET_TTL_MINUTES} minutes. If this wasn't you, ignore this email and your password stays the same.`,
        html: `<p>Someone asked to reset the password for your PostPilot account.</p><p><a href="${link}">Choose a new password</a></p><p>The link works once and expires in ${RESET_TTL_MINUTES} minutes. If this wasn't you, ignore this email and your password stays the same.</p>`,
      });
    } catch (e) {
      await resets.revoke(token);
      throw e;
    }
    logger.info("user.reset_requested", { userId: user.id });
  } catch (e) {
    logger.error("user.reset_email_failed", { error: e instanceof Error ? e.message : String(e) });
  }
}
