import { describe, expect, it, vi, beforeEach } from "vitest";
import { removeLike } from "./remove";

const getUser = vi.fn();
const eq2 = vi.fn();
const eq1 = vi.fn(() => ({ eq: eq2 }));
const deleteFn = vi.fn(() => ({ eq: eq1 }));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/supabase", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser },
    from: () => ({ delete: deleteFn }),
  })),
}));

beforeEach(() => {
  vi.clearAllMocks();
  getUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
  eq2.mockResolvedValue({ error: null });
});

describe("removeLike", () => {
  it("ログインユーザーのlikesをDELETEする", async () => {
    await removeLike("recipe-1");
    expect(deleteFn).toHaveBeenCalled();
    expect(eq1).toHaveBeenCalledWith("user_id", "user-1");
    expect(eq2).toHaveBeenCalledWith("recipe_id", "recipe-1");
  });

  it("未ログインの場合はSupabaseを呼ばない", async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    await removeLike("recipe-1");
    expect(deleteFn).not.toHaveBeenCalled();
  });
});
