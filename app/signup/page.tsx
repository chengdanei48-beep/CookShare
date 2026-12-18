"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signup } from "@/server/auth/signup";

export default function SignupPage() {
  const [state, formAction, isPending] = useActionState(signup, null);

  return (
    <main>
      <div className="login-box card">
        <h1>CookShare</h1>
        <h2>新規登録</h2>
        <form action={formAction}>
          <div>
            <label htmlFor="nickname">ニックネーム(任意)</label>
            <input id="nickname" name="nickname" type="text" maxLength={50} />
          </div>
          <div>
            <label htmlFor="email">メールアドレス</label>
            <input
              id="email"
              name="email"
              type="email"
              required
              aria-invalid={state?.error ? true : undefined}
              aria-describedby={state?.error ? "signup-error" : undefined}
            />
          </div>
          <div>
            <label htmlFor="password">パスワード(8文字以上)</label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              aria-invalid={state?.error ? true : undefined}
              aria-describedby={state?.error ? "signup-error" : undefined}
            />
          </div>
          {state?.error && (
            <p id="signup-error" role="alert">
              {state.error}
            </p>
          )}
          <p>
            <button type="submit" disabled={isPending}>
              登録する
            </button>
          </p>
        </form>
        <p>
          アカウントをお持ちの場合は<Link href="/login">ログイン</Link>
        </p>
      </div>
    </main>
  );
}
