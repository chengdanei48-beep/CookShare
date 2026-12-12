import { NextResponse } from "next/server";
import { createClient } from "@/server/supabase";
import { buildExternalKeywords, type MoodSearchInput } from "@/lib/moodSearch";
import { fetchOwnCandidates } from "@/server/moodSearch/ownRecipes";
import { fetchExternalCandidates } from "@/server/moodSearch/rakuten";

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

  const keywords = buildExternalKeywords(body);
  const externalCandidates =
    keywords.length > 0 ? await fetchExternalCandidates(keywords, process.env.RAKUTEN_APP_ID ?? "") : [];

  return NextResponse.json({ candidates: [...ownCandidates, ...externalCandidates] });
}
