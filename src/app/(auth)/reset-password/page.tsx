import type { Metadata } from "next";
import Link from "next/link";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { isResetTokenValid } from "@/features/auth/server/check-reset-token";

// The address holds a secret token: keep it out of search engines and Referer headers.
export const metadata: Metadata = { title: "Choose a new password", robots: { index: false }, referrer: "no-referrer" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams;
  // Opening the page only checks the link. It is used up on submit, so email scanners can't burn it.
  if (typeof token === "string" && (await isResetTokenValid(token))) return <ResetPasswordForm token={token} />;
  return (
    <div className="w-full max-w-sm space-y-5">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">This link has expired</h1>
        <p className="mt-2 text-sm text-muted">Reset links work once, for 30 minutes, and a newer link replaces an older one.</p>
      </div>
      <Link href="/forgot-password" className="btn btn-primary btn-lg w-full">Send a new link</Link>
    </div>
  );
}
