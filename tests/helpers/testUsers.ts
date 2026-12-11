import { createClient } from "@supabase/supabase-js";

export function uniqueTestEmail(prefix: string): string {
  return `cookshare.${prefix}.${Date.now()}.${Math.random().toString(36).slice(2)}@example.com`;
}

// service role keyが無い環境(キー未設定のローカル実行・CI)では黙ってスキップする。
// E2Eが本番と同じSupabaseプロジェクトにテストユーザーを作り続けるのを防ぐための後始末。
export async function deleteTestUserByEmail(email: string): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return;
  }

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data } = await admin.auth.admin.listUsers();
  const user = data?.users.find((u) => u.email === email);
  if (user) {
    await admin.auth.admin.deleteUser(user.id);
  }
}
