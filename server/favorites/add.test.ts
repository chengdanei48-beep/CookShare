import { describe, expect, it, vi, beforeEach } from "vitest";
import { addFavorite } from "./add";

const getUser = vi.fn();
const upsert = vi.fn();

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/supabase", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser },
    from: () => ({ upsert }),
  })),
}));

beforeEach(() => {
  vi.clearAllMocks();
  getUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
  upsert.mockResolvedValue({ error: null });
});

describe("addFavorite", () => {
  it("ログインユーザーのfavoritesをUPSERTする(重複は無視)", async () => {
    await addFavorite("recipe-1");
    expect(upsert).toHaveBeenCalledWith(
      { user_id: "user-1", recipe_id: "recipe-1" },
      { onConflict: "user_id,recipe_id", ignoreDuplicates: true },
    );
  });

  it("未ログインの場合はSupabaseを呼ばない", async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    await addFavorite("recipe-1");
    expect(upsert).not.toHaveBeenCalled();
  });
});
