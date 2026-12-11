import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import SignupPage from "./page";
import { signup } from "@/server/auth/signup";

vi.mock("@/server/auth/signup", () => ({
  signup: vi.fn(),
}));

describe("SignupPage", () => {
  it("ニックネーム・メールアドレス・パスワード入力欄と登録ボタンを表示する", () => {
    render(<SignupPage />);
    expect(screen.getByLabelText("ニックネーム(任意)")).toBeInTheDocument();
    expect(screen.getByLabelText("メールアドレス")).toBeInTheDocument();
    expect(screen.getByLabelText("パスワード(8文字以上)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "登録する" })).toBeInTheDocument();
  });

  it("メールアドレス重複時はエラーメッセージを表示する", async () => {
    vi.mocked(signup).mockResolvedValue({
      error: "このメールアドレスは既に登録されています",
    });
    const user = userEvent.setup();
    render(<SignupPage />);

    await user.type(screen.getByLabelText("メールアドレス"), "user@example.com");
    await user.type(screen.getByLabelText("パスワード(8文字以上)"), "password123");
    await user.click(screen.getByRole("button", { name: "登録する" }));

    expect(
      await screen.findByText("このメールアドレスは既に登録されています"),
    ).toBeInTheDocument();
  });
});
