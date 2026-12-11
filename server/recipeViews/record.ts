import { createClient } from "@/server/supabase";

export async function recordRecipeView(userId: string, recipeId: string): Promise<void> {
  const supabase = await createClient();
  await supabase
    .from("recipe_views")
    .upsert(
      { user_id: userId, recipe_id: recipeId, viewed_at: new Date().toISOString() },
      { onConflict: "user_id,recipe_id" },
    );
}
