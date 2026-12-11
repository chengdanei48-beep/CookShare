import { createClient } from "@/server/supabase";
import { filterRecipes, type SearchQuery } from "@/lib/recipeSearch";

export type SearchResult = { id: string; title: string };

export async function searchRecipes(userId: string, query: SearchQuery): Promise<SearchResult[]> {
  if (!query.keyword?.trim() && !query.ingredient?.trim()) {
    return [];
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("recipes")
    .select("id, title, ingredients(name)")
    .eq("user_id", userId)
    .order("posted_at", { ascending: false });

  const searchable = (data ?? []).map((recipe) => ({
    id: recipe.id,
    title: recipe.title,
    ingredientNames: (Array.isArray(recipe.ingredients) ? recipe.ingredients : []).map(
      (i: { name: string }) => i.name,
    ),
  }));

  return filterRecipes(searchable, query).map((r) => ({ id: r.id, title: r.title }));
}
