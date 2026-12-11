"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login } from "@/server/auth/login";

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState(login, null);

  return (
    <main>
      <h1>ログイン</h1>
      <form action={formAction}>
        <div>
          <label htmlFor="email">メールアドレス</label>
          <input
            id="email"
            name="email"
            type="email"
            required
            aria-invalid={state?.error ? true : undefined}
            aria-describedby={state?.error ? "login-error" : undefined}
          />
        </div>
        <div>
          <label htmlFor="password">パスワード</label>
          <input
            id="password"
            name="password"
            type="password"
            required
            aria-invalid={state?.error ? true : undefined}
            aria-describedby={state?.error ? "login-error" : undefined}
          />
        </div>
        {state?.error && (
          <p id="login-error" role="alert">
            {state.error}
          </p>
        )}
        <button type="submit" disabled={isPending}>
          ログイン
        </button>
      </form>
      <p>
        アカウントをお持ちでない場合は<Link href="/signup">新規登録</Link>
      </p>
    </main>
  );
}
