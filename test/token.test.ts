import { describe, expect, it } from "vitest";
import { signSessionToken, verifySessionToken } from "@/features/auth/server/token";

const SECRET = "x".repeat(32);

describe("session token", () => {
  it("round-trips the user id and session version", async () => {
    expect(await verifySessionToken(await signSessionToken({ userId: "u1", ver: 3 }, SECRET), SECRET)).toEqual({ userId: "u1", ver: 3 });
  });

  it("rejects a token with no session version", async () => {
    const { SignJWT } = await import("jose");
    const old = await new SignJWT({ userId: "u1" }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("1h").sign(new TextEncoder().encode(SECRET));
    expect(await verifySessionToken(old, SECRET)).toBeNull();
  });

  it("rejects a token signed with another secret, garbage and missing values", async () => {
    const token = await signSessionToken({ userId: "u1", ver: 0 }, SECRET);
    expect(await verifySessionToken(token, "y".repeat(32))).toBeNull();
    expect(await verifySessionToken("not-a-jwt", SECRET)).toBeNull();
    expect(await verifySessionToken(undefined, SECRET)).toBeNull();
    expect(await verifySessionToken(token, "")).toBeNull();
  });
});
