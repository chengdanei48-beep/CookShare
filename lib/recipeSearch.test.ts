import { describe, it, expect } from "vitest";
import { filterRecipes } from "./recipeSearch";

const recipes = [
  { id: "1", title: "野菜カレー", ingredientNames: ["にんじん", "じゃがいも"] },
  { id: "2", title: "肉じゃが", ingredientNames: ["じゃがいも", "牛肉"] },
  { id: "3", title: "きのこパスタ", ingredientNames: ["しめじ", "パスタ"] },
];

describe("filterRecipes", () => {
  it("キーワード・材料いずれも未指定なら全件を返す", () => {
    expect(filterRecipes(recipes, {})).toHaveLength(3);
  });

  it("キーワードがタイトルに完全一致する場合はヒットする", () => {
    const result = filterRecipes(recipes, { keyword: "肉じゃが" });
    expect(result.map((r) => r.id)).toEqual(["2"]);
  });

  it("キーワードがタイトルに部分一致する場合もヒットする", () => {
    const result = filterRecipes(recipes, { keyword: "カレー" });
    expect(result.map((r) => r.id)).toEqual(["1"]);
  });

  it("キーワードがどのタイトルにも一致しない場合は0件", () => {
    const result = filterRecipes(recipes, { keyword: "ラーメン" });
    expect(result).toHaveLength(0);
  });

  it("材料名で一致する(他の材料は無視)", () => {
    const result = filterRecipes(recipes, { ingredient: "じゃがいも" });
    expect(result.map((r) => r.id).sort()).toEqual(["1", "2"]);
  });

  it("キーワード・材料の両方を指定した場合はAND条件になる", () => {
    const result = filterRecipes(recipes, { keyword: "カレー", ingredient: "じゃがいも" });
    expect(result.map((r) => r.id)).toEqual(["1"]);

    const noMatch = filterRecipes(recipes, { keyword: "肉じゃが", ingredient: "しめじ" });
    expect(noMatch).toHaveLength(0);
  });

  it("大文字・小文字を区別しない", () => {
    const result = filterRecipes(
      [{ id: "4", title: "Curry Rice", ingredientNames: ["Carrot"] }],
      { keyword: "curry" },
    );
    expect(result).toHaveLength(1);
  });
});
