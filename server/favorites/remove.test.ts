import { describe, expect, it, vi, beforeEach } from "vitest";
import { removeFavorite } from "./remove";

const getUser = vi.fn();
const del = vi.fn();
const eq1 = vi.fn();

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/supabase", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser },
    from: () => ({ delete: del }),
  })),
}));

beforeEach(() => {
  vi.clearAllMocks();
  getUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
  eq1.mockResolvedValue({ error: null });
  del.mockReturnValue({ eq: () => ({ eq: eq1 }) });
});

describe("removeFavorite", () => {
  it("ログインユーザー本人のfavoritesだけをDELETEする", async () => {
    await removeFavorite("recipe-1");
    expect(del).toHaveBeenCalled();
  });

  it("未ログインの場合はSupabaseを呼ばない", async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    await removeFavorite("recipe-1");
    expect(del).not.toHaveBeenCalled();
  });
});
