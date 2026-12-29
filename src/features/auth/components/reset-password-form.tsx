"use client";

import Link from "next/link";
import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { resetPassword, type ResetState } from "../actions";
import { PasswordField } from "./password-field";

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action] = useActionState<ResetState, FormData>(resetPassword, { status: "idle" });
  return (
    <form action={action} className="w-full max-w-sm space-y-5">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Choose a new password</h1>
        <p className="mt-2 text-sm text-muted">You&apos;ll be signed out on every device.</p>
      </div>
      <input type="hidden" name="token" value={token} />
      <PasswordField label="New password" isNew />
      {state.status === "error" && <p role="alert" className="rounded-xl bg-[color-mix(in_oklab,var(--danger)_12%,transparent)] px-3.5 py-2.5 text-sm text-danger">{state.message}</p>}
      <SubmitButton pendingLabel="Saving..." className="btn-lg w-full">Save new password</SubmitButton>
      <p className="text-center text-sm text-muted"><Link href="/forgot-password" className="font-semibold text-brand hover:underline">Send a new link</Link></p>
    </form>
  );
}
