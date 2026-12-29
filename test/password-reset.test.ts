import { PGlite } from "@electric-sql/pglite";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { passwordResetStore } from "@/features/auth/server/password-reset";
import type { DB } from "@/server/db";
import { DDL } from "@/server/ddl";
import * as schema from "@/server/schema";

let db: DB, userId: string;
const age = (mins: number) => db.execute(sql`UPDATE password_resets SET created_at = created_at - make_interval(mins => ${mins}::int), expires_at = expires_at - make_interval(mins => ${mins}::int)`);
const user = async () => (await db.select().from(schema.users).where(eq(schema.users.id, userId)))[0];

beforeEach(async () => {
  db = drizzle(new PGlite(), { schema }) as unknown as DB;
  for (const stmt of DDL.split("\n").map((l) => l.trim()).filter(Boolean)) await db.execute(sql.raw(stmt));
  [{ id: userId }] = await db.insert(schema.users).values({ name: "A", email: "a@example.com", passwordHash: "old" }).returning({ id: schema.users.id });
});

describe("passwordResetStore", () => {
  it("changes the password and ends every session, once", async () => {
    const resets = passwordResetStore(db);
    const token = (await resets.issue(userId))!;
    expect(await resets.isValid(token)).toBe(true);
    const results = await Promise.all([resets.consume(token, "new"), resets.consume(token, "new")]);
    expect(results.filter(Boolean)).toEqual([userId]);
    expect(await user()).toMatchObject({ passwordHash: "new", sessionVersion: 1 });
    expect(await resets.isValid(token)).toBe(false);
  });

  it("stores only a hash of the token", async () => {
    const token = await passwordResetStore(db).issue(userId);
    const [row] = await db.select().from(schema.passwordResets);
    expect(row.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(row.tokenHash).not.toBe(token);
  });

  it("rejects an expired or made-up token", async () => {
    const resets = passwordResetStore(db);
    const token = (await resets.issue(userId))!;
    await age(31);
    expect(await resets.isValid(token)).toBe(false);
    expect(await resets.consume(token, "new")).toBeNull();
    expect(await resets.consume("made-up", "new")).toBeNull();
    expect((await user()).passwordHash).toBe("old");
  });

  it("issues one link per cooldown, and a newer link replaces the older one", async () => {
    const resets = passwordResetStore(db);
    const burst = await Promise.all(Array.from({ length: 5 }, () => resets.issue(userId)));
    const [first, ...extra] = burst.filter((t) => t !== null);
    expect(extra).toHaveLength(0);
    await age(3);
    const second = (await resets.issue(userId))!;
    expect(await resets.isValid(first)).toBe(false);
    expect(await resets.isValid(second)).toBe(true);
  });

  it("lets the user ask again at once when the email failed", async () => {
    const resets = passwordResetStore(db);
    await resets.revoke((await resets.issue(userId))!);
    expect(await resets.issue(userId)).not.toBeNull();
  });
});
