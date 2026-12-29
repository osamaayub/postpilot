import "server-only";
import { getDb } from "@/server/db";
import { passwordResetStore } from "./password-reset";

export const isResetTokenValid = async (token: string) => passwordResetStore(await getDb()).isValid(token);
