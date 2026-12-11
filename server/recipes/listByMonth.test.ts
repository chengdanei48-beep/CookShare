import { describe, expect, it, vi, beforeEach } from "vitest";
import { listRecipesByMonth } from "./listByMonth";

const recipesSelectChain = {
  eq: vi.fn(),
  gte: vi.fn(),
  lte: vi.fn(),
  order: vi.fn(),
};
const viewsSelectChain = {
  eq: vi.fn(),
  in: vi.fn(),
};

vi.mock("@/server/supabase", () => ({
  createClient: vi.fn(async () => ({
    from: (table: string) => {
      if (table === "recipes") {
        return { select: () => recipesSelectChain };
      }
      if (table === "recipe_views") {
        return { select: () => viewsSelectChain };
      }
      throw new Error(`unexpected table: ${table}`);
    },
  })),
}));

beforeEach(() => {
  vi.clearAllMocks();
  recipesSelectChain.eq.mockReturnValue(recipesSelectChain);
  recipesSelectChain.gte.mockReturnValue(recipesSelectChain);
  recipesSelectChain.lte.mockReturnValue(recipesSelectChain);
  recipesSelectChain.order.mockResolvedValue({ data: [], error: null });
  viewsSelectChain.eq.mockReturnValue(viewsSelectChain);
  viewsSelectChain.in.mockResolvedValue({ data: [], error: null });
});

describe("listRecipesByMonth", () => {
  it("レシピが無い月は空のMapを返す", async () => {
    const result = await listRecipesByMonth("user-1", "user-1", 2026, 1);
    expect(result.size).toBe(0);
  });

  it("同じ日の複数レシピを1つのエントリにまとめる", async () => {
    recipesSelectChain.order.mockResolvedValue({
      data: [
        { id: "r1", title: "カレー", posted_at: "2026-01-05" },
        { id: "r2", title: "シチュー", posted_at: "2026-01-05" },
      ],
      error: null,
    });

    const result = await listRecipesByMonth("user-1", "user-1", 2026, 1);

    expect(result.size).toBe(1);
    const entry = result.get("2026-01-05");
    expect(entry?.recipes).toEqual([
      { id: "r1", title: "カレー" },
      { id: "r2", title: "シチュー" },
    ]);
  });

  it("recipe_viewsに記録済みのレシピがある日はviewed=trueになる", async () => {
    recipesSelectChain.order.mockResolvedValue({
      data: [{ id: "r1", title: "カレー", posted_at: "2026-01-05" }],
      error: null,
    });
    viewsSelectChain.in.mockResolvedValue({ data: [{ recipe_id: "r1" }], error: null });

    const result = await listRecipesByMonth("user-1", "user-1", 2026, 1);

    expect(result.get("2026-01-05")?.viewed).toBe(true);
  });

  it("recipe_viewsに記録が無い日はviewed=falseになる", async () => {
    recipesSelectChain.order.mockResolvedValue({
      data: [{ id: "r1", title: "カレー", posted_at: "2026-01-05" }],
      error: null,
    });
    viewsSelectChain.in.mockResolvedValue({ data: [], error: null });

    const result = await listRecipesByMonth("user-1", "user-1", 2026, 1);

    expect(result.get("2026-01-05")?.viewed).toBe(false);
  });

  it("対象ユーザー(owner)と閲覧者(viewer)が異なる場合、viewedはviewer基準で判定する(S-006)", async () => {
    recipesSelectChain.order.mockResolvedValue({
      data: [{ id: "r1", title: "カレー", posted_at: "2026-01-05" }],
      error: null,
    });
    viewsSelectChain.in.mockResolvedValue({ data: [{ recipe_id: "r1" }], error: null });

    await listRecipesByMonth("owner-1", "viewer-1", 2026, 1);

    expect(recipesSelectChain.eq).toHaveBeenCalledWith("user_id", "owner-1");
    expect(viewsSelectChain.eq).toHaveBeenCalledWith("user_id", "viewer-1");
  });
});
