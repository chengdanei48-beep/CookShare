import { createClient } from "@/server/supabase";

export type LikeInfo = { count: number; liked: boolean };

export async function getLikeInfo(userId: string | null, recipeId: string): Promise<LikeInfo> {
  const supabase = await createClient();

  const { count } = await supabase
    .from("likes")
    .select("id", { count: "exact", head: true })
    .eq("recipe_id", recipeId);

  let liked = false;
  if (userId) {
    const { data } = await supabase
      .from("likes")
      .select("id")
      .eq("user_id", userId)
      .eq("recipe_id", recipeId)
      .maybeSingle();
    liked = !!data;
  }

  return { count: count ?? 0, liked };
}
