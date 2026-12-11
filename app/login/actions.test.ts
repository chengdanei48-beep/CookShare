import { describe, expect, it, vi } from "vitest";
import { login } from "./actions";

const signInWithPassword = vi.fn();
const redirectMock = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: { signInWithPassword },
  })),
}));

vi.mock("next/navigation", () => ({
  redirect: (...args: unknown[]) => redirectMock(...args),
}));

function formDataOf(values: Record<string, string>) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(values)) {
    formData.set(key, value);
  }
  return formData;
}

describe("login action", () => {
  it("メールアドレスの形式が不正な場合はSupabaseを呼ばずにエラーを返す", async () => {
    const result = await login(null, formDataOf({ email: "invalid", password: "password123" }));
    expect(result).toEqual({ error: "メールアドレスの形式が正しくありません" });
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  it("パスワードが8文字未満の場合はSupabaseを呼ばずにエラーを返す", async () => {
    const result = await login(
      null,
      formDataOf({ email: "user@example.com", password: "short" }),
    );
    expect(result).toEqual({ error: "パスワードは8文字以上で入力してください" });
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  it("Supabaseが認証エラーを返す場合は固定のエラーメッセージを返す", async () => {
    signInWithPassword.mockResolvedValue({ error: { message: "Invalid login credentials" } });
    const result = await login(
      null,
      formDataOf({ email: "user@example.com", password: "wrongpassword" }),
    );
    expect(result).toEqual({ error: "メールアドレスまたはパスワードが正しくありません" });
  });

  it("成功時はトップへリダイレクトする", async () => {
    signInWithPassword.mockResolvedValue({ error: null });
    await login(null, formDataOf({ email: "user@example.com", password: "password123" }));
    expect(redirectMock).toHaveBeenCalledWith("/");
  });
});
