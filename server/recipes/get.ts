import { createClient } from "@/server/supabase";

export type RecipeDetail = {
  id: string;
  user_id: string;
  title: string;
  posted_at: string;
  cooking_time: number | null;
  calorie: number | null;
  reason: string | null;
  image_url: string | null;
  ingredients: { name: string; amount: string | null }[];
  steps: { step_number: number; content: string }[];
};

export async function getRecipeForEdit(recipeId: string): Promise<RecipeDetail | null> {
  const supabase = await createClient();

  const { data: recipe } = await supabase
    .from("recipes")
    .select("id, user_id, title, posted_at, cooking_time, calorie, reason, image_url")
    .eq("id", recipeId)
    .maybeSingle();

  if (!recipe) {
    return null;
  }

  const { data: ingredients } = await supabase
    .from("ingredients")
    .select("name, amount")
    .eq("recipe_id", recipeId)
    .order("sort_order", { ascending: true });

  const { data: steps } = await supabase
    .from("steps")
    .select("step_number, content")
    .eq("recipe_id", recipeId)
    .order("step_number", { ascending: true });

  return {
    ...recipe,
    ingredients: ingredients ?? [],
    steps: steps ?? [],
  };
}
