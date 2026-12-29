"use client";

import Link from "next/link";
import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { login, signup, type AuthState } from "../actions";
import { PasswordField } from "./password-field";

export function AuthForm({ mode, demo, notice }: { mode: "login" | "signup"; notice?: string; demo?: { email: string; password: string } }) {
  const [state, action] = useActionState<AuthState, FormData>(mode === "login" ? login : signup, { status: "idle" });
  const fields = state.status === "error" ? state.fields : undefined;
  const isLogin = mode === "login";

  return (
    <form action={action} className="w-full max-w-sm space-y-5">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">{isLogin ? "Welcome back" : "Create your account"}</h1>
        <p className="mt-2 text-sm text-muted">{isLogin ? "Sign in to write your next post." : "Free forever. 10 AI posts a day, no credit card."}</p>
      </div>

      {notice && <p role="status" className="rounded-xl bg-brand-soft px-3.5 py-2.5 text-sm text-brand">{notice}</p>}

      {demo && (
        <p className="rounded-xl border border-[color-mix(in_oklab,var(--brand)_30%,var(--line))] bg-brand-soft px-3.5 py-2.5 text-sm text-brand">
          Demo account filled in. Just press <span className="font-semibold">Sign in</span>.
        </p>
      )}

      {!isLogin && (
        <div>
          <label htmlFor="name" className="mb-1.5 block text-sm font-medium">Name</label>
          <input id="name" name="name" required autoComplete="name" defaultValue={fields?.name} placeholder="Ada Lovelace" className="input" />
        </div>
      )}
      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm font-medium">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" defaultValue={fields?.email ?? demo?.email} placeholder="you@example.com" className="input" />
      </div>
      <div>
        <PasswordField isNew={!isLogin} defaultValue={demo?.password} />
        {isLogin && <p className="mt-2 text-right text-sm"><Link href="/forgot-password" className="font-medium text-brand hover:underline">Forgot password?</Link></p>}
      </div>

      {state.status === "error" && <p role="alert" className="rounded-xl bg-[color-mix(in_oklab,var(--danger)_12%,transparent)] px-3.5 py-2.5 text-sm text-danger">{state.message}</p>}

      <SubmitButton pendingLabel={isLogin ? "Signing in..." : "Creating account..."} className="btn-lg w-full">{isLogin ? "Sign in" : "Create account"}</SubmitButton>

      <p className="text-center text-sm text-muted">
        {isLogin ? "New here? " : "Have an account? "}
        <Link href={isLogin ? "/signup" : "/login"} className="font-semibold text-brand hover:underline">{isLogin ? "Create an account" : "Sign in"}</Link>
      </p>
    </form>
  );
}
