import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import type { DB } from "@/server/db";
import { passwordResets, users } from "@/server/schema";

export const RESET_TTL_MINUTES = 30;
export const RESET_COOLDOWN_MINUTES = 2;

// Only the hash is stored, so a leaked database holds no working links.
// A fast hash is fine here: the token is 256 random bits, not a guessable password.
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
const minutes = (n: number) => sql`make_interval(mins => ${n}::int)`;

export function passwordResetStore(db: DB) {
  return {
    /**
     * Returns a new token, or null when one was issued in the last few minutes.
     * One row per user and one atomic upsert: a new link replaces the old one, and requests can't race the cooldown.
     */
    async issue(userId: string): Promise<string | null> {
      const token = randomBytes(32).toString("base64url");
      const values = { tokenHash: hashToken(token), createdAt: sql`now()`, expiresAt: sql`now() + ${minutes(RESET_TTL_MINUTES)}` };
      const rows = await db.insert(passwordResets).values({ userId, ...values })
        .onConflictDoUpdate({ target: passwordResets.userId, set: values, setWhere: lt(passwordResets.createdAt, sql`now() - ${minutes(RESET_COOLDOWN_MINUTES)}`) })
        .returning({ userId: passwordResets.userId });
      return rows.length ? token : null;
    },
    /** Forget a token whose email could not be sent, so the user can try again at once. */
    async revoke(token: string): Promise<void> {
      await db.delete(passwordResets).where(eq(passwordResets.tokenHash, hashToken(token)));
    },
    async isValid(token: string): Promise<boolean> {
      const rows = await db.select({ userId: passwordResets.userId }).from(passwordResets).where(and(eq(passwordResets.tokenHash, hashToken(token)), gt(passwordResets.expiresAt, sql`now()`)));
      return rows.length > 0;
    },
    /**
     * Uses up the token and saves the new password together, or does neither.
     * DELETE ... RETURNING makes the link single-use; the new session version signs out every device.
     */
    async consume(token: string, passwordHash: string): Promise<string | null> {
      return db.transaction(async (tx) => {
        const [row] = await tx.delete(passwordResets).where(and(eq(passwordResets.tokenHash, hashToken(token)), gt(passwordResets.expiresAt, sql`now()`))).returning({ userId: passwordResets.userId });
        if (!row) return null;
        await tx.update(users).set({ passwordHash, sessionVersion: sql`${users.sessionVersion} + 1` }).where(eq(users.id, row.userId));
        return row.userId;
      });
    },
  };
}
