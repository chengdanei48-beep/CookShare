import { describe, expect, it, vi, beforeEach } from "vitest";
import { listFavorites, isFavorite } from "./list";

const order = vi.fn();
const maybeSingle = vi.fn();

vi.mock("@/server/supabase", () => ({
  createClient: vi.fn(async () => ({
    from: (table: string) => {
      if (table === "favorites") {
        return {
          select: () => ({
            eq: () => ({
              order,
              eq: () => ({ maybeSingle }),
            }),
          }),
        };
      }
      throw new Error(`unexpected table: ${table}`);
    },
  })),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("listFavorites", () => {
  it("お気に入りのレシピ一覧を返す(オブジェクト形式のrecipes)", async () => {
    order.mockResolvedValue({
      data: [{ recipes: { id: "r1", title: "カレー" } }],
      error: null,
    });
    const result = await listFavorites("user-1");
    expect(result).toEqual([{ id: "r1", title: "カレー" }]);
  });

  it("recipesが配列形式でもnicknameを取り出せる", async () => {
    order.mockResolvedValue({
      data: [{ recipes: [{ id: "r2", title: "シチュー" }] }],
      error: null,
    });
    const result = await listFavorites("user-1");
    expect(result).toEqual([{ id: "r2", title: "シチュー" }]);
  });

  it("お気に入りが無い場合は空配列を返す", async () => {
    order.mockResolvedValue({ data: [], error: null });
    const result = await listFavorites("user-1");
    expect(result).toEqual([]);
  });
});

describe("isFavorite", () => {
  it("登録済みならtrueを返す", async () => {
    maybeSingle.mockResolvedValue({ data: { id: "f1" }, error: null });
    expect(await isFavorite("user-1", "recipe-1")).toBe(true);
  });

  it("未登録ならfalseを返す", async () => {
    maybeSingle.mockResolvedValue({ data: null, error: null });
    expect(await isFavorite("user-1", "recipe-1")).toBe(false);
  });
});
