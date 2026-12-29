import { z } from "zod";

// Normalise first, then validate, so " Osama@Example.com " is accepted.
const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email"));

const newPassword = z.string().min(8, "Password must be at least 8 characters").max(128, "Password must be at most 128 characters");

export const SignupSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email,
  password: newPassword,
});

export const LoginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password").max(128),
});

export const ForgotPasswordSchema = z.object({ email });

export const ResetPasswordSchema = z.object({ token: z.string().min(1).max(200), password: newPassword });
