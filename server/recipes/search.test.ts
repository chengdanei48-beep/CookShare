import { describe, expect, it, vi, beforeEach } from "vitest";
import { searchRecipes } from "./search";

const order = vi.fn();

vi.mock("@/server/supabase", () => ({
  createClient: vi.fn(async () => ({
    from: () => ({ select: () => ({ eq: () => ({ order }) }) }),
  })),
}));

beforeEach(() => {
  vi.clearAllMocks();
  order.mockResolvedValue({
    data: [
      { id: "1", title: "野菜カレー", ingredients: [{ name: "にんじん" }] },
      { id: "2", title: "肉じゃが", ingredients: [{ name: "じゃがいも" }] },
    ],
    error: null,
  });
});

describe("searchRecipes", () => {
  it("キーワード・材料いずれも未指定ならSupabaseを呼ばずに空配列を返す", async () => {
    const result = await searchRecipes("user-1", {});
    expect(result).toEqual([]);
    expect(order).not.toHaveBeenCalled();
  });

  it("キーワードに一致するレシピのみ返す", async () => {
    const result = await searchRecipes("user-1", { keyword: "カレー" });
    expect(result).toEqual([{ id: "1", title: "野菜カレー" }]);
  });

  it("材料に一致するレシピのみ返す", async () => {
    const result = await searchRecipes("user-1", { ingredient: "じゃがいも" });
    expect(result).toEqual([{ id: "2", title: "肉じゃが" }]);
  });
});
