"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import type { ActionState } from "@/lib/result";
import { logger } from "@/lib/logger";
import { getDb } from "@/server/db";
import { canSendEmail } from "@/server/email";
import { ProfileSchema } from "./profile";
import { ForgotPasswordSchema, LoginSchema, ResetPasswordSchema, SignupSchema } from "./schemas";
import { getCurrentUser } from "./server/current-user";
import { hashPassword, verifyPassword } from "./server/password";
import { passwordResetStore } from "./server/password-reset";
import { sendResetEmail } from "./server/reset-email";
import { createSession, destroySession } from "./server/session";
import { userRepository } from "./server/user-repository";

export type AuthState = ActionState<{ name: string; email: string }>;
const echo = (f: FormData) => ({ name: String(f.get("name") ?? ""), email: String(f.get("email") ?? "") });

export async function signup(_: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = SignupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message, fields: echo(formData) };
  const user = await userRepository.create({ name: parsed.data.name, email: parsed.data.email, passwordHash: await hashPassword(parsed.data.password) });
  if (!user) return { status: "error", message: "An account with this email already exists", fields: echo(formData) };
  logger.info("user.signup", { userId: user.id });
  await createSession(user.id, 0); // a new account starts at version 0
  redirect("/write");
}

export async function login(_: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = LoginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message, fields: echo(formData) };
  const creds = await userRepository.findCredentials(parsed.data.email);
  if (!(await verifyPassword(parsed.data.password, creds?.passwordHash)) || !creds) {
    logger.warn("user.login_failed");
    return { status: "error", message: "Wrong email or password", fields: echo(formData) };
  }
  await createSession(creds.id, creds.sessionVersion);
  redirect("/write");
}

export async function logout() {
  await destroySession();
  redirect("/");
}

/** Raise the session version: every copy of every token, on every device, stops working. */
export async function logoutEverywhere() {
  const user = await getCurrentUser();
  await userRepository.bumpSessionVersion(user.id);
  logger.info("user.logout_everywhere", { userId: user.id });
  await destroySession();
  redirect("/login");
}

export type ForgotState = ActionState<{ email: string }>;

/** Same answer, in the same time, whether or not the account exists: the lookup and the email run after the response. */
export async function requestPasswordReset(_: ForgotState, formData: FormData): Promise<ForgotState> {
  const fields = { email: String(formData.get("email") ?? "") };
  const parsed = ForgotPasswordSchema.safeParse(fields);
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message, fields };
  if (!canSendEmail()) {
    logger.error("email.not_configured", { note: "Set RESEND_API_KEY and APP_URL to turn on password resets" });
    return { status: "error", message: "Password reset is not available right now. Please try again later.", fields };
  }
  after(() => sendResetEmail(parsed.data.email));
  return { status: "success", message: `If ${parsed.data.email} has an account, a reset link is on its way. It expires in 30 minutes. Nothing after a couple of minutes? Check your spam folder, then ask again.` };
}

export type ResetState = ActionState;

export async function resetPassword(_: ResetState, formData: FormData): Promise<ResetState> {
  const parsed = ResetPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };
  const resets = passwordResetStore(await getDb());
  const expired: ResetState = { status: "error", message: "This link has expired or was already used. Send a new one below." };
  if (!(await resets.isValid(parsed.data.token))) return expired; // skip the slow hash for junk tokens
  const userId = await resets.consume(parsed.data.token, await hashPassword(parsed.data.password));
  if (!userId) return expired;
  logger.info("user.password_reset", { userId });
  await destroySession();
  redirect("/login?reset=1");
}

export type ProfileState = ActionState<{ name: string; headline: string; defaultTone: string; defaultLength: string }>;

export async function updateProfile(_: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await getCurrentUser(); // never trust the client
  const fields = { name: String(formData.get("name") ?? ""), headline: String(formData.get("headline") ?? ""), defaultTone: String(formData.get("defaultTone") ?? ""), defaultLength: String(formData.get("defaultLength") ?? "") };
  const parsed = ProfileSchema.safeParse(fields);
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message, fields };
  await userRepository.updateProfile(user.id, parsed.data);
  logger.info("user.profile_updated", { userId: user.id });
  revalidatePath("/", "layout"); // header name, preview headline and Write defaults
  return { status: "success", message: "Profile saved" };
}
