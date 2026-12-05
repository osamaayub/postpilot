import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/features/auth/server/token";

/**
 * A token can be correctly signed but still dead (its session version is old).
 * proxy.ts only checks the signature, so it would bounce /login back to /write forever.
 * Clearing the cookie here breaks that loop. Pages cannot delete cookies; a Route Handler can.
 */
export function GET(req: NextRequest) {
  const res = NextResponse.redirect(new URL("/login", req.url));
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
