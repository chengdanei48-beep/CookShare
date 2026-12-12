import { createClient } from "@/server/supabase";
import { filterByCalorieLimit } from "@/lib/moodSearch";

export type OwnCandidate = { source: "own"; id: string; title: string; url: string };

export async function fetchOwnCandidates(userId: string, calorieLimit: number | null): Promise<OwnCandidate[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("recipes")
    .select("id, title, calorie")
    .eq("user_id", userId)
    .order("posted_at", { ascending: false });

  const filtered = filterByCalorieLimit(data ?? [], calorieLimit);
  return filtered.map((recipe) => ({
    source: "own" as const,
    id: recipe.id,
    title: recipe.title,
    url: `/recipes/${recipe.id}`,
  }));
}
