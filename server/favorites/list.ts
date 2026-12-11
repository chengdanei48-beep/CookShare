import { createClient } from "@/server/supabase";

export type FavoriteRecipe = { id: string; title: string };

export async function listFavorites(userId: string): Promise<FavoriteRecipe[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("favorites")
    .select("recipes(id, title)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  return (data ?? [])
    .map((row) => {
      const recipe = row.recipes as FavoriteRecipe | FavoriteRecipe[] | null;
      return Array.isArray(recipe) ? recipe[0] : recipe;
    })
    .filter((recipe): recipe is FavoriteRecipe => recipe != null);
}

export async function isFavorite(userId: string, recipeId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("favorites")
    .select("id")
    .eq("user_id", userId)
    .eq("recipe_id", recipeId)
    .maybeSingle();

  return !!data;
}
