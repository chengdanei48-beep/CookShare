import { createClient } from "@/server/supabase";

export type RecipeComment = {
  content: string | null;
  rating: number;
  created_at: string;
  nickname: string | null;
};

export type RecipeDetailView = {
  id: string;
  user_id: string;
  title: string;
  posted_at: string;
  cooking_time: number | null;
  calorie: number | null;
  reason: string | null;
  imageSignedUrl: string | null;
  ingredients: { name: string; amount: string | null }[];
  steps: { step_number: number; content: string }[];
  comments: RecipeComment[];
};

export async function getRecipeDetail(recipeId: string): Promise<RecipeDetailView | null> {
  const supabase = await createClient();

  const [{ data: recipe }, { data: ingredients }, { data: steps }, { data: comments }] = await Promise.all([
    supabase
      .from("recipes")
      .select("id, user_id, title, posted_at, cooking_time, calorie, reason, image_url")
      .eq("id", recipeId)
      .maybeSingle(),
    supabase
      .from("ingredients")
      .select("name, amount")
      .eq("recipe_id", recipeId)
      .order("sort_order", { ascending: true }),
    supabase
      .from("steps")
      .select("step_number, content")
      .eq("recipe_id", recipeId)
      .order("step_number", { ascending: true }),
    supabase
      .from("comments")
      .select("content, rating, created_at, profiles(nickname)")
      .eq("recipe_id", recipeId)
      .order("created_at", { ascending: true }),
  ]);

  if (!recipe) {
    return null;
  }

  let imageSignedUrl: string | null = null;
  if (recipe.image_url) {
    const { data: signed } = await supabase.storage
      .from("recipe-images")
      .createSignedUrl(recipe.image_url, 60 * 60);
    imageSignedUrl = signed?.signedUrl ?? null;
  }

  return {
    ...recipe,
    imageSignedUrl,
    ingredients: ingredients ?? [],
    steps: steps ?? [],
    comments: (comments ?? []).map((c) => {
      const profile = c.profiles as { nickname: string } | { nickname: string }[] | null;
      const nickname = Array.isArray(profile) ? profile[0]?.nickname : profile?.nickname;
      return {
        content: c.content,
        rating: c.rating,
        created_at: c.created_at,
        nickname: nickname ?? null,
      };
    }),
  };
}
