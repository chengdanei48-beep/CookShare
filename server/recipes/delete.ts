"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/server/supabase";

export async function deleteRecipe(recipeId: string): Promise<void> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) {
    return;
  }

  const { data: existing } = await supabase
    .from("recipes")
    .select("user_id, image_url")
    .eq("id", recipeId)
    .maybeSingle();

  if (!existing || existing.user_id !== userId) {
    return;
  }

  if (existing.image_url) {
    await supabase.storage.from("recipe-images").remove([existing.image_url]);
  }

  const { error: deleteError } = await supabase.from("recipes").delete().eq("id", recipeId);
  if (deleteError) {
    return;
  }

  redirect("/");
}
