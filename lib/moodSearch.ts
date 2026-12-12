export type Cuisine = "japanese" | "western" | "chinese";
export type MainIngredient = "meat" | "fish";

export type MoodSearchInput = {
  wantsPreviousRecipes: boolean;
  wantsHearty: boolean;
  hasNoAppetite: boolean;
  calorieLimit: number | null;
  cuisine: Cuisine | null;
  wantsRich: boolean;
  mainIngredient: MainIngredient | null;
};

const CUISINE_LABELS: Record<Cuisine, string> = {
  japanese: "和食",
  western: "洋食",
  chinese: "中華",
};

const MAIN_INGREDIENT_LABELS: Record<MainIngredient, string> = {
  meat: "肉",
  fish: "魚",
};

export function filterByCalorieLimit<T extends { calorie: number | null }>(
  recipes: T[],
  limit: number | null,
): T[] {
  if (limit === null) {
    return recipes;
  }
  return recipes.filter((recipe) => recipe.calorie === null || recipe.calorie <= limit);
}

export function buildExternalKeywords(input: MoodSearchInput): string[] {
  const keywords: string[] = [];
  if (input.cuisine) {
    keywords.push(CUISINE_LABELS[input.cuisine]);
  }
  if (input.mainIngredient) {
    keywords.push(MAIN_INGREDIENT_LABELS[input.mainIngredient]);
  }
  if (input.wantsRich) {
    keywords.push("こってり");
  }
  if (input.wantsHearty) {
    keywords.push("ボリューム");
  }
  if (input.hasNoAppetite) {
    keywords.push("さっぱり");
  }
  return keywords;
}

export function paginateCandidates<T>(
  candidates: T[],
  page: number,
  pageSize = 3,
): { items: T[]; hasMore: boolean } {
  const start = page * pageSize;
  const items = candidates.slice(start, start + pageSize);
  const hasMore = start + pageSize < candidates.length;
  return { items, hasMore };
}
