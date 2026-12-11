"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/server/supabase";

export async function addFavorite(recipeId: string): Promise<void> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) {
    return;
  }

  await supabase
    .from("favorites")
    .upsert({ user_id: userId, recipe_id: recipeId }, { onConflict: "user_id,recipe_id", ignoreDuplicates: true });

  revalidatePath(`/recipes/${recipeId}`);
  revalidatePath("/favorites");
}
