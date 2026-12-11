"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { validateEmail, validatePassword } from "@/lib/validation/auth";

export type AuthActionState = { error: string } | null;

export async function login(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  const emailResult = validateEmail(email);
  if (!emailResult.valid) {
    return { error: emailResult.error };
  }
  const passwordResult = validatePassword(password);
  if (!passwordResult.valid) {
    return { error: passwordResult.error };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return { error: "メールアドレスまたはパスワードが正しくありません" };
  }

  redirect("/");
}
