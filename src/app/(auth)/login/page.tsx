import type { Metadata } from "next";
import { connection } from "next/server";
import { AuthForm } from "@/features/auth/components/auth-form";
import { demoAccount } from "@/features/auth/server/demo";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ reset?: string }> }) {
  await connection(); // decide per request (runtime env), not at build time
  // After a reset, don't prefill the demo password: it may be the one that was just changed.
  if ((await searchParams).reset) return <AuthForm mode="login" notice="Password changed. Sign in with your new one." />;
  return <AuthForm mode="login" demo={demoAccount()} />;
}
