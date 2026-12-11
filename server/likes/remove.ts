"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/server/supabase";

export async function removeLike(recipeId: string): Promise<void> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) {
    return;
  }

  await supabase.from("likes").delete().eq("user_id", userId).eq("recipe_id", recipeId);

  revalidatePath(`/recipes/${recipeId}`);
}
