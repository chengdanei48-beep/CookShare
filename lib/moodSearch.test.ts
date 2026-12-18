import { describe, it, expect } from "vitest";
import {
  filterByCalorieLimit,
  buildExternalKeywords,
  buildSpoonacularQuery,
  buildGoogleTranslateProxyUrl,
  paginateCandidates,
} from "./moodSearch";
import type { MoodSearchInput } from "./moodSearch";

const baseInput: MoodSearchInput = {
  wantsPreviousRecipes: false,
  wantsHearty: false,
  hasNoAppetite: false,
  calorieLimit: null,
  cuisine: null,
  wantsRich: false,
  mainIngredient: null,
};

describe("filterByCalorieLimit", () => {
  const recipes = [
    { id: "a", calorie: 1499 },
    { id: "b", calorie: 1500 },
    { id: "c", calorie: 1501 },
    { id: "d", calorie: null },
  ];

  it("上限値がnullなら絞り込まない", () => {
    expect(filterByCalorieLimit(recipes, null).map((r) => r.id)).toEqual(["a", "b", "c", "d"]);
  });

  it("上限値未満のレシピは含む(境界値)", () => {
    expect(filterByCalorieLimit(recipes, 1500).map((r) => r.id)).toContain("a");
  });

  it("上限値と同値のレシピは含む(境界値)", () => {
    expect(filterByCalorieLimit(recipes, 1500).map((r) => r.id)).toContain("b");
  });

  it("上限値を超えるレシピは除外する(境界値+1)", () => {
    expect(filterByCalorieLimit(recipes, 1500).map((r) => r.id)).not.toContain("c");
  });

  it("calorieがnull(未入力)のレシピは判定不能なので除外しない", () => {
    expect(filterByCalorieLimit(recipes, 1500).map((r) => r.id)).toContain("d");
  });
});

describe("buildExternalKeywords", () => {
  it("チェック項目がすべて未指定なら空配列を返す", () => {
    expect(buildExternalKeywords(baseInput)).toEqual([]);
  });

  it("cuisineが指定されていればキーワードに含む", () => {
    expect(buildExternalKeywords({ ...baseInput, cuisine: "japanese" })).toContain("和食");
  });

  it("wantsRichがtrueならキーワードに含む", () => {
    expect(buildExternalKeywords({ ...baseInput, wantsRich: true })).toContain("こってり");
  });

  it("mainIngredientが指定されていればキーワードに含む", () => {
    expect(buildExternalKeywords({ ...baseInput, mainIngredient: "meat" })).toContain("肉");
    expect(buildExternalKeywords({ ...baseInput, mainIngredient: "fish" })).toContain("魚");
  });

  it("wantsHearty/hasNoAppetiteはそれぞれ対応するキーワードになる", () => {
    expect(buildExternalKeywords({ ...baseInput, wantsHearty: true })).toContain("ボリューム");
    expect(buildExternalKeywords({ ...baseInput, hasNoAppetite: true })).toContain("さっぱり");
  });

  it("複数指定した場合はすべて含む(順序は条件の列順)", () => {
    const keywords = buildExternalKeywords({
      ...baseInput,
      cuisine: "chinese",
      mainIngredient: "fish",
    });
    expect(keywords).toEqual(["中華", "魚"]);
  });

  it("wantsPreviousRecipesとcalorieLimitはキーワードに影響しない", () => {
    expect(
      buildExternalKeywords({ ...baseInput, wantsPreviousRecipes: true, calorieLimit: 1000 }),
    ).toEqual([]);
  });
});

describe("buildSpoonacularQuery", () => {
  // Spoonacularのcomplex Searchは cuisine と query(自由文検索)をAND条件で絞り込むため、
  // 組み合わせるとほぼ0件になる(実機確認済み)。そのため肉/魚はqueryではなくincludeIngredients
  // (材料名絞り込み、cuisineと組み合わせても機能する)を使う。こってり系・モリモリ食べたい・
  // 食欲が出ないはSpoonacularに対応する構造化パラメータが無く、query化するとcuisineとの組み合わせで
  // 候補が消えるため、外部API検索条件には含めない(前回登録した料理の絞り込みには影響しない)。
  it("チェック項目がすべて未指定ならcuisines・includeIngredientsともに空配列", () => {
    expect(buildSpoonacularQuery(baseInput)).toEqual({ cuisines: [], includeIngredients: [] });
  });

  it("cuisineがjapaneseならcuisinesは[\"Japanese\"]", () => {
    expect(buildSpoonacularQuery({ ...baseInput, cuisine: "japanese" }).cuisines).toEqual(["Japanese"]);
  });

  it("cuisineがchineseならcuisinesは[\"Chinese\"]", () => {
    expect(buildSpoonacularQuery({ ...baseInput, cuisine: "chinese" }).cuisines).toEqual(["Chinese"]);
  });

  it("cuisineがwesternならEuropean/American+Asian系(Thai/Vietnamese/Korean)を含む", () => {
    expect(buildSpoonacularQuery({ ...baseInput, cuisine: "western" }).cuisines).toEqual([
      "European",
      "American",
      "Thai",
      "Vietnamese",
      "Korean",
    ]);
  });

  it("mainIngredientが指定されていればincludeIngredientsに含む", () => {
    expect(buildSpoonacularQuery({ ...baseInput, mainIngredient: "meat" }).includeIngredients).toEqual([
      "meat",
    ]);
    expect(buildSpoonacularQuery({ ...baseInput, mainIngredient: "fish" }).includeIngredients).toEqual([
      "fish",
    ]);
  });

  it("wantsRich/wantsHearty/hasNoAppetiteはcuisines・includeIngredientsに影響しない(外部API検索条件には含めない)", () => {
    expect(buildSpoonacularQuery({ ...baseInput, wantsRich: true })).toEqual({
      cuisines: [],
      includeIngredients: [],
    });
    expect(buildSpoonacularQuery({ ...baseInput, wantsHearty: true })).toEqual({
      cuisines: [],
      includeIngredients: [],
    });
    expect(buildSpoonacularQuery({ ...baseInput, hasNoAppetite: true })).toEqual({
      cuisines: [],
      includeIngredients: [],
    });
  });

  it("cuisineとmainIngredientを両方指定した場合は両方に反映される", () => {
    const result = buildSpoonacularQuery({
      ...baseInput,
      cuisine: "japanese",
      mainIngredient: "fish",
    });
    expect(result).toEqual({ cuisines: ["Japanese"], includeIngredients: ["fish"] });
  });

  it("wantsPreviousRecipesとcalorieLimitはcuisines/includeIngredientsに影響しない", () => {
    expect(
      buildSpoonacularQuery({ ...baseInput, wantsPreviousRecipes: true, calorieLimit: 1000 }),
    ).toEqual({ cuisines: [], includeIngredients: [] });
  });
});

describe("buildGoogleTranslateProxyUrl", () => {
  it("URLをGoogle翻訳のページ翻訳プロキシ経由のURLに変換する", () => {
    expect(buildGoogleTranslateProxyUrl("https://example.com/recipe/123")).toBe(
      "https://translate.google.com/translate?sl=en&tl=ja&u=" +
        encodeURIComponent("https://example.com/recipe/123"),
    );
  });

  it("クエリパラメータを含むURLも正しくエンコードする", () => {
    const original = "https://example.com/recipe?id=1&ref=a b";
    expect(buildGoogleTranslateProxyUrl(original)).toBe(
      "https://translate.google.com/translate?sl=en&tl=ja&u=" + encodeURIComponent(original),
    );
  });

  it("空文字の場合は空文字を返す(ラップしない)", () => {
    expect(buildGoogleTranslateProxyUrl("")).toBe("");
  });
});

describe("paginateCandidates", () => {
  const candidates = Array.from({ length: 7 }, (_, i) => ({ id: String(i) }));

  it("0件の場合は空ページでhasMoreがfalse", () => {
    const result = paginateCandidates([], 0);
    expect(result).toEqual({ items: [], hasMore: false });
  });

  it("1〜3件の場合は1ページでhasMoreがfalse(「他の候補」無効)", () => {
    const threeCandidates = candidates.slice(0, 3);
    const result = paginateCandidates(threeCandidates, 0);
    expect(result.items).toHaveLength(3);
    expect(result.hasMore).toBe(false);
  });

  it("4件以上の場合は3件ずつに分割し、次ページがあればhasMoreがtrue", () => {
    const result = paginateCandidates(candidates, 0);
    expect(result.items.map((c) => c.id)).toEqual(["0", "1", "2"]);
    expect(result.hasMore).toBe(true);
  });

  it("最終ページではhasMoreがfalseになる(候補を使い切る)", () => {
    const result = paginateCandidates(candidates, 2);
    expect(result.items.map((c) => c.id)).toEqual(["6"]);
    expect(result.hasMore).toBe(false);
  });

  it("pageSizeを変更できる", () => {
    const result = paginateCandidates(candidates, 0, 5);
    expect(result.items).toHaveLength(5);
    expect(result.hasMore).toBe(true);
  });
});
