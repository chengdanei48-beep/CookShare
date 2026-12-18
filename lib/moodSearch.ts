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

const CUISINE_SPOONACULAR: Record<Cuisine, string[]> = {
  japanese: ["Japanese"],
  chinese: ["Chinese"],
  // 「洋食」はSpoonacularにWestern相当の区分が無いため、European/Americanに加え
  // 非日中のAsian系(Thai/Vietnamese/Korean)も混ぜて候補の幅を広げる(UIの選択肢は増やさない)。
  western: ["European", "American", "Thai", "Vietnamese", "Korean"],
};

const MAIN_INGREDIENT_QUERY_WORDS: Record<MainIngredient, string> = {
  meat: "meat",
  fish: "fish",
};

export function buildSpoonacularQuery(input: MoodSearchInput): { cuisines: string[]; query: string } {
  const cuisines = input.cuisine ? CUISINE_SPOONACULAR[input.cuisine] : [];

  const queryWords: string[] = [];
  if (input.mainIngredient) {
    queryWords.push(MAIN_INGREDIENT_QUERY_WORDS[input.mainIngredient]);
  }
  if (input.wantsRich) {
    queryWords.push("rich");
  }
  if (input.wantsHearty) {
    queryWords.push("hearty");
  }
  if (input.hasNoAppetite) {
    queryWords.push("light");
  }

  return { cuisines, query: queryWords.join(" ") };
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
