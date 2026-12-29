"use client";

import Link from "next/link";
import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { requestPasswordReset, type ForgotState } from "../actions";

export function ForgotPasswordForm() {
  const [state, action] = useActionState<ForgotState, FormData>(requestPasswordReset, { status: "idle" });

  if (state.status === "success") {
    return (
      <div className="w-full max-w-sm space-y-5" role="status">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Check your email</h1>
          <p className="mt-2 text-sm text-muted">{state.message}</p>
        </div>
        <Link href="/login" className="btn btn-primary btn-lg w-full">Back to sign in</Link>
      </div>
    );
  }

  return (
    <form action={action} className="w-full max-w-sm space-y-5">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Forgot your password?</h1>
        <p className="mt-2 text-sm text-muted">Enter your email and we&apos;ll send you a link to choose a new one.</p>
      </div>
      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm font-medium">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" defaultValue={state.status === "error" ? state.fields?.email : undefined} placeholder="you@example.com" className="input" />
      </div>
      {state.status === "error" && <p role="alert" className="rounded-xl bg-[color-mix(in_oklab,var(--danger)_12%,transparent)] px-3.5 py-2.5 text-sm text-danger">{state.message}</p>}
      <SubmitButton pendingLabel="Sending..." className="btn-lg w-full">Send reset link</SubmitButton>
      <p className="text-center text-sm text-muted">Remembered it? <Link href="/login" className="font-semibold text-brand hover:underline">Sign in</Link></p>
    </form>
  );
}
