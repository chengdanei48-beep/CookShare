import { createClient } from "@/server/supabase";
import { toDateKey, daysInMonth } from "@/lib/calendar";

export type DayRecipes = {
  dateKey: string;
  recipes: { id: string; title: string }[];
  viewed: boolean;
};

export async function listRecipesByMonth(
  ownerId: string,
  viewerId: string,
  year: number,
  month: number,
): Promise<Map<string, DayRecipes>> {
  const supabase = await createClient();
  const lastDay = daysInMonth(year, month);
  const from = toDateKey(year, month, 1);
  const to = toDateKey(year, month, lastDay);

  const { data: recipes } = await supabase
    .from("recipes")
    .select("id, title, posted_at")
    .eq("user_id", ownerId)
    .gte("posted_at", from)
    .lte("posted_at", to)
    .order("created_at", { ascending: true });

  const byDate = new Map<string, DayRecipes>();
  for (const recipe of recipes ?? []) {
    const dateKey = recipe.posted_at;
    const entry: DayRecipes = byDate.get(dateKey) ?? { dateKey, recipes: [], viewed: false };
    entry.recipes.push({ id: recipe.id, title: recipe.title });
    byDate.set(dateKey, entry);
  }

  if (byDate.size > 0) {
    const recipeIds = (recipes ?? []).map((r) => r.id);
    const { data: views } = await supabase
      .from("recipe_views")
      .select("recipe_id")
      .eq("user_id", viewerId)
      .in("recipe_id", recipeIds);
    const viewedRecipeIds = new Set((views ?? []).map((v) => v.recipe_id));

    for (const entry of byDate.values()) {
      entry.viewed = entry.recipes.some((r) => viewedRecipeIds.has(r.id));
    }
  }

  return byDate;
}
