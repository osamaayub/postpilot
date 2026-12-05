import { SignJWT, jwtVerify } from "jose";

// Pure JWT helpers shared by proxy.ts (edge-safe) and the server. No Next.js imports.
export const SESSION_COOKIE = "postpilot_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;
/** ver = the user's session_version when the token was issued. */
export type SessionPayload = { userId: string; ver: number };

const key = (secret: string) => new TextEncoder().encode(secret);

export function signSessionToken(payload: SessionPayload, secret: string) {
  return new SignJWT(payload).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(`${SESSION_TTL_SECONDS}s`).sign(key(secret));
}

export async function verifySessionToken(token: string | undefined, secret: string): Promise<SessionPayload | null> {
  if (!token || !secret) return null;
  try {
    const { payload } = await jwtVerify(token, key(secret), { algorithms: ["HS256"] });
    if (typeof payload.userId !== "string" || !Number.isInteger(payload.ver)) return null;
    return { userId: payload.userId, ver: payload.ver as number };
  } catch {
    return null;
  }
}
