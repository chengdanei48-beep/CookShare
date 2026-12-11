import { createClient } from "@/server/supabase";

export type OtherUser = { id: string; nickname: string };

export async function listOtherUsers(currentUserId: string): Promise<OtherUser[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, nickname")
    .neq("id", currentUserId)
    .order("nickname", { ascending: true });

  return data ?? [];
}
