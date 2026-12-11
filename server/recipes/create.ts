"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/server/supabase";
import { parseRecipeForm } from "./parse";
import type { RecipeActionState } from "./types";

export async function createRecipe(
  _prevState: RecipeActionState,
  formData: FormData,
): Promise<RecipeActionState> {
  const parsed = parseRecipeForm(formData);
  if (!parsed.ok) {
    return { error: parsed.error };
  }
  const { title, cookingTime, calorie, reason, ingredients, steps, image } = parsed.data;

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) {
    redirect("/login");
  }

  let imageUrl: string | null = null;
  if (image) {
    const path = `${userId}/${Date.now()}-${image.name}`;
    const { error: uploadError } = await supabase.storage
      .from("recipe-images")
      .upload(path, image);
    if (uploadError) {
      return { error: "投稿に失敗しました。時間をおいて再度お試しください" };
    }
    imageUrl = path;
  }

  const { data: recipe, error: insertError } = await supabase
    .from("recipes")
    .insert({
      user_id: userId,
      title,
      cooking_time: cookingTime,
      calorie,
      reason,
      image_url: imageUrl,
    })
    .select("id")
    .single();

  if (insertError || !recipe) {
    return { error: "投稿に失敗しました。時間をおいて再度お試しください" };
  }

  const { error: ingredientsError } = await supabase.from("ingredients").insert(
    ingredients.map((ingredient, index) => ({
      recipe_id: recipe.id,
      name: ingredient.name,
      amount: ingredient.amount || null,
      sort_order: index,
    })),
  );
  const { error: stepsError } = await supabase.from("steps").insert(
    steps.map((content, index) => ({
      recipe_id: recipe.id,
      step_number: index + 1,
      content,
    })),
  );

  if (ingredientsError || stepsError) {
    return { error: "投稿に失敗しました。時間をおいて再度お試しください" };
  }

  redirect(`/recipes/${recipe.id}/edit`);
}
