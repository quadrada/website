"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

export type LoginState =
  | { step: "email"; email?: string; error?: string }
  | { step: "code"; email: string; error?: string };

const emailSchema = z.email().trim().toLowerCase();
const codeSchema = z
  .string()
  .transform((value) => value.replace(/\s/g, ""))
  .pipe(z.string().regex(/^\d{6}$/));

const HTTP_TOO_MANY_REQUESTS = 429;

export async function submitLogin(_previous: LoginState, formData: FormData): Promise<LoginState> {
  if (formData.get("intent") === "verify") return verifyCode(formData);
  return sendCode(formData);
}

async function sendCode(formData: FormData): Promise<LoginState> {
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) {
    return { step: "email", error: "Escreve um endereço de email válido." };
  }
  const email = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false },
  });

  if (error?.status === HTTP_TOO_MANY_REQUESTS) {
    return {
      step: "email",
      email,
      error: "Demasiados pedidos. Espera um minuto e tenta outra vez.",
    };
  }
  // Any other error (e.g. unknown email) moves on as if it worked, so the form never reveals
  // which addresses have an account.
  return { step: "code", email };
}

async function verifyCode(formData: FormData): Promise<LoginState> {
  const email = emailSchema.safeParse(formData.get("email"));
  if (!email.success) return { step: "email", error: "Escreve um endereço de email válido." };

  const code = codeSchema.safeParse(formData.get("code"));
  if (!code.success) {
    return { step: "code", email: email.data, error: "O código tem 6 algarismos." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    email: email.data,
    token: code.data,
    type: "email",
  });
  if (error) {
    return { step: "code", email: email.data, error: "Código inválido ou expirado." };
  }

  redirect("/backoffice");
}
