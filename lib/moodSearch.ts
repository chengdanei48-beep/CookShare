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

// SpoonacularのcomplexSearchは`cuisine`と自由文検索`query`をAND条件で絞り込むため、
// 組み合わせるとほぼ0件になる(実機確認済み)。`includeIngredients`(材料名絞り込み)は
// `cuisine`と組み合わせても機能するため、mainIngredientはこちらに積む。
// こってり系・モリモリ食べたい・食欲が出ないはSpoonacularに対応する構造化パラメータが無く、
// `query`化すると`cuisine`との組み合わせで候補が消えるため、外部API検索条件には含めない
// (「前回登録した料理」の絞り込み(filterByCalorieLimit)には影響しない)。
export function buildSpoonacularQuery(
  input: MoodSearchInput,
): { cuisines: string[]; includeIngredients: string[] } {
  const cuisines = input.cuisine ? CUISINE_SPOONACULAR[input.cuisine] : [];
  const includeIngredients = input.mainIngredient ? [MAIN_INGREDIENT_QUERY_WORDS[input.mainIngredient]] : [];

  return { cuisines, includeIngredients };
}

const GOOGLE_TRANSLATE_PROXY_BASE = "https://translate.google.com/translate?sl=en&tl=ja&u=";

// 外部候補(Spoonacular)のクリック先URLを、Google翻訳のページ翻訳プロキシ経由に変換する。
// 元サイトの内容をCookShare側に取り込まず、外部サイトをそのまま日本語表示で開くための変換のみ行う。
export function buildGoogleTranslateProxyUrl(url: string): string {
  if (!url) {
    return "";
  }
  return `${GOOGLE_TRANSLATE_PROXY_BASE}${encodeURIComponent(url)}`;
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
