import { describe, expect, it, vi, beforeEach } from "vitest";
import { recordRecipeView } from "./record";

const upsert = vi.fn();

vi.mock("@/server/supabase", () => ({
  createClient: vi.fn(async () => ({
    from: (table: string) => {
      if (table === "recipe_views") {
        return { upsert };
      }
      throw new Error(`unexpected table: ${table}`);
    },
  })),
}));

beforeEach(() => {
  vi.clearAllMocks();
  upsert.mockResolvedValue({ error: null });
});

describe("recordRecipeView", () => {
  it("user_id/recipe_idでrecipe_viewsをUPSERTする", async () => {
    await recordRecipeView("user-1", "recipe-1");

    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({ user_id: "user-1", recipe_id: "recipe-1" }),
      { onConflict: "user_id,recipe_id" },
    );
  });
});
