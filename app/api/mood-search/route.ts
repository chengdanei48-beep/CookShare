import { NextResponse } from "next/server";
import { createClient } from "@/server/supabase";
import { buildSpoonacularQuery, type MoodSearchInput } from "@/lib/moodSearch";
import { fetchOwnCandidates } from "@/server/moodSearch/ownRecipes";
import { fetchExternalCandidates } from "@/server/moodSearch/spoonacular";

function isValidInput(body: unknown): body is MoodSearchInput {
  if (typeof body !== "object" || body === null) {
    return false;
  }
  const input = body as Record<string, unknown>;
  return (
    typeof input.wantsPreviousRecipes === "boolean" &&
    typeof input.wantsHearty === "boolean" &&
    typeof input.hasNoAppetite === "boolean" &&
    (input.calorieLimit === null || typeof input.calorieLimit === "number") &&
    (input.cuisine === null || typeof input.cuisine === "string") &&
    typeof input.wantsRich === "boolean" &&
    (input.mainIngredient === null || typeof input.mainIngredient === "string")
  );
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "ログインが必要です" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!isValidInput(body)) {
    return NextResponse.json({ error: "検索条件が正しくありません" }, { status: 400 });
  }

  const ownCandidates = body.wantsPreviousRecipes
    ? await fetchOwnCandidates(userId, body.calorieLimit)
    : [];

  const { cuisines, includeIngredients } = buildSpoonacularQuery(body);
  const externalCandidates =
    cuisines.length > 0 || includeIngredients.length > 0
      ? await fetchExternalCandidates(cuisines, includeIngredients, process.env.SPOONACULAR_API_KEY ?? "")
      : [];

  return NextResponse.json({ candidates: [...ownCandidates, ...externalCandidates] });
}
