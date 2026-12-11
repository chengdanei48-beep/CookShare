"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/server/supabase";
import { parseCommentForm } from "./parse";
import type { CommentActionState } from "./types";

export async function createComment(
  recipeId: string,
  _prevState: CommentActionState,
  formData: FormData,
): Promise<CommentActionState> {
  const parsed = parseCommentForm(formData);
  if (!parsed.ok) {
    return { error: parsed.error };
  }
  const { rating, content } = parsed.data;

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) {
    return null;
  }

  const { error } = await supabase.from("comments").insert({
    recipe_id: recipeId,
    user_id: userId,
    rating,
    content,
  });

  if (error) {
    return { error: "コメントの投稿に失敗しました。時間をおいて再度お試しください" };
  }

  revalidatePath(`/recipes/${recipeId}`);
  return { success: true };
}
