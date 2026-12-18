import { describe, it, expect } from "vitest";
import { filterByCalorieLimit, buildExternalKeywords, buildSpoonacularQuery, paginateCandidates } from "./moodSearch";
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
  it("チェック項目がすべて未指定ならcuisinesは空配列・queryは空文字", () => {
    expect(buildSpoonacularQuery(baseInput)).toEqual({ cuisines: [], query: "" });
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

  it("mainIngredientが指定されていればqueryに含む", () => {
    expect(buildSpoonacularQuery({ ...baseInput, mainIngredient: "meat" }).query).toBe("meat");
    expect(buildSpoonacularQuery({ ...baseInput, mainIngredient: "fish" }).query).toBe("fish");
  });

  it("wantsRich/wantsHearty/hasNoAppetiteはそれぞれ対応する英語キーワードになる", () => {
    expect(buildSpoonacularQuery({ ...baseInput, wantsRich: true }).query).toBe("rich");
    expect(buildSpoonacularQuery({ ...baseInput, wantsHearty: true }).query).toBe("hearty");
    expect(buildSpoonacularQuery({ ...baseInput, hasNoAppetite: true }).query).toBe("light");
  });

  it("複数指定した場合はqueryにスペース区切りで含む(順序は条件の列順)", () => {
    const result = buildSpoonacularQuery({
      ...baseInput,
      mainIngredient: "fish",
      wantsRich: true,
      hasNoAppetite: true,
    });
    expect(result.query).toBe("fish rich light");
  });

  it("wantsPreviousRecipesとcalorieLimitはcuisines/queryに影響しない", () => {
    expect(
      buildSpoonacularQuery({ ...baseInput, wantsPreviousRecipes: true, calorieLimit: 1000 }),
    ).toEqual({ cuisines: [], query: "" });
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
