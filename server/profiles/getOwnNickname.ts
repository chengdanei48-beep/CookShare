import { createClient } from "@/server/supabase";

export async function getOwnNickname(userId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("nickname").eq("id", userId).single();

  return data?.nickname ?? null;
}
