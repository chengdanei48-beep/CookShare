"use server";

import { createClient } from "@/server/supabase";
import { toDateKey } from "@/lib/calendar";
import { parseRecipeForm } from "./parse";
import type { RecipeActionState } from "./types";

export async function updateRecipe(
  recipeId: string,
  _prevState: RecipeActionState,
  formData: FormData,
): Promise<RecipeActionState> {
  const now = new Date();
  const todayDateKey = toDateKey(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const parsed = parseRecipeForm(formData, todayDateKey);
  if (!parsed.ok) {
    return { error: parsed.error };
  }
  const { title, postedDate, cookingTime, calorie, reason, ingredients, steps, image } =
    parsed.data;

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) {
    return { error: "このレシピを編集する権限がありません" };
  }

  const { data: existing } = await supabase
    .from("recipes")
    .select("user_id, image_url")
    .eq("id", recipeId)
    .maybeSingle();

  if (!existing || existing.user_id !== userId) {
    return { error: "このレシピを編集する権限がありません" };
  }

  let imageUrl: string | null = existing.image_url;
  if (image) {
    const path = `${userId}/${Date.now()}-${image.name}`;
    const { error: uploadError } = await supabase.storage
      .from("recipe-images")
      .upload(path, image);
    if (uploadError) {
      return { error: "保存に失敗しました。時間をおいて再度お試しください" };
    }
    imageUrl = path;
  }

  const { error: updateError } = await supabase
    .from("recipes")
    .update({
      title,
      posted_at: postedDate,
      cooking_time: cookingTime,
      calorie,
      reason,
      image_url: imageUrl,
      updated_at: new Date().toISOString(),
    })
    .eq("id", recipeId);

  if (updateError) {
    return { error: "保存に失敗しました。時間をおいて再度お試しください" };
  }

  await supabase.from("ingredients").delete().eq("recipe_id", recipeId);
  await supabase.from("steps").delete().eq("recipe_id", recipeId);

  const { error: ingredientsError } = await supabase.from("ingredients").insert(
    ingredients.map((ingredient, index) => ({
      recipe_id: recipeId,
      name: ingredient.name,
      amount: ingredient.amount || null,
      sort_order: index,
    })),
  );
  const { error: stepsError } = await supabase.from("steps").insert(
    steps.map((content, index) => ({
      recipe_id: recipeId,
      step_number: index + 1,
      content,
    })),
  );

  if (ingredientsError || stepsError) {
    return { error: "保存に失敗しました。時間をおいて再度お試しください" };
  }

  return { success: true };
}
