import { describe, expect, it, vi } from "vitest";
import { signup } from "./signup";

const signUp = vi.fn();
const redirectMock = vi.fn();

vi.mock("@/server/supabase", () => ({
  createClient: vi.fn(async () => ({
    auth: { signUp },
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

describe("signup action", () => {
  it("メールアドレスの形式が不正な場合はSupabaseを呼ばずにエラーを返す", async () => {
    const result = await signup(null, formDataOf({ email: "invalid", password: "password123" }));
    expect(result).toEqual({ error: "メールアドレスの形式が正しくありません" });
    expect(signUp).not.toHaveBeenCalled();
  });

  it("パスワードが8文字未満の場合はSupabaseを呼ばずにエラーを返す", async () => {
    const result = await signup(
      null,
      formDataOf({ email: "user@example.com", password: "short" }),
    );
    expect(result).toEqual({ error: "パスワードは8文字以上で入力してください" });
    expect(signUp).not.toHaveBeenCalled();
  });

  it("ニックネームが50文字を超える場合はSupabaseを呼ばずにエラーを返す", async () => {
    const result = await signup(
      null,
      formDataOf({
        email: "user@example.com",
        password: "password123",
        nickname: "a".repeat(51),
      }),
    );
    expect(result).toEqual({ error: "ニックネームは50文字以内で入力してください" });
    expect(signUp).not.toHaveBeenCalled();
  });

  it("メールアドレス重複時は専用のエラーメッセージを返す", async () => {
    signUp.mockResolvedValue({ error: { message: "User already registered" } });
    const result = await signup(
      null,
      formDataOf({ email: "user@example.com", password: "password123" }),
    );
    expect(result).toEqual({ error: "このメールアドレスは既に登録されています" });
  });

  it("その他のSupabaseエラー時は汎用のエラーメッセージを返す", async () => {
    signUp.mockResolvedValue({ error: { message: "Something went wrong" } });
    const result = await signup(
      null,
      formDataOf({ email: "user@example.com", password: "password123" }),
    );
    expect(result).toEqual({ error: "新規登録に失敗しました。時間をおいて再度お試しください" });
  });

  it("ニックネーム入力時はoptions.dataに渡す", async () => {
    signUp.mockResolvedValue({ error: null });
    await signup(
      null,
      formDataOf({ email: "user@example.com", password: "password123", nickname: "たろう" }),
    );
    expect(signUp).toHaveBeenCalledWith({
      email: "user@example.com",
      password: "password123",
      options: { data: { nickname: "たろう" } },
    });
  });

  it("ニックネーム未入力時はoptionsを渡さない", async () => {
    signUp.mockResolvedValue({ error: null });
    await signup(null, formDataOf({ email: "user@example.com", password: "password123" }));
    expect(signUp).toHaveBeenCalledWith({
      email: "user@example.com",
      password: "password123",
      options: undefined,
    });
  });

  it("成功時はトップへリダイレクトする", async () => {
    signUp.mockResolvedValue({ error: null });
    await signup(null, formDataOf({ email: "user@example.com", password: "password123" }));
    expect(redirectMock).toHaveBeenCalledWith("/");
  });
});
