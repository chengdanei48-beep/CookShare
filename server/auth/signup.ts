"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/server/supabase";
import { validateEmail, validateNickname, validatePassword } from "@/lib/validation/auth";

export type AuthActionState = { error: string } | null;

export async function signup(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const nickname = String(formData.get("nickname") ?? "").trim();

  const emailResult = validateEmail(email);
  if (!emailResult.valid) {
    return { error: emailResult.error };
  }
  const passwordResult = validatePassword(password);
  if (!passwordResult.valid) {
    return { error: passwordResult.error };
  }
  const nicknameResult = validateNickname(nickname);
  if (!nicknameResult.valid) {
    return { error: nicknameResult.error };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: nickname ? { data: { nickname } } : undefined,
  });

  if (error) {
    if (error.message === "User already registered") {
      return { error: "このメールアドレスは既に登録されています" };
    }
    return { error: "新規登録に失敗しました。時間をおいて再度お試しください" };
  }

  redirect("/");
}
