import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/server/supabase";
import { logout } from "@/server/auth/logout";

async function UserStatus() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const email = data.user?.email;

  if (!email) {
    return null;
  }

  return (
    <>
      <p>{email}でログイン中です</p>
      <p>
        <Link href="/recipes/new">レシピを投稿する</Link>
      </p>
      <form action={logout}>
        <button type="submit">ログアウト</button>
      </form>
    </>
  );
}

export default function Home() {
  return (
    <main>
      <h1>CookShare</h1>
      <p>実装中です。マイページ(カレンダー等)は今後のフェーズで追加します。</p>
      <Suspense fallback={null}>
        <UserStatus />
      </Suspense>
    </main>
  );
}
