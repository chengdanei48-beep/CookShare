import { describe, expect, it, vi, beforeEach } from "vitest";
import { deleteRecipe } from "./delete";

const redirectMock = vi.fn();
const getUser = vi.fn();
const recipesSelectMaybeSingle = vi.fn();
const recipesDelete = vi.fn();
const storageRemove = vi.fn();

vi.mock("next/navigation", () => ({
  redirect: (...args: unknown[]) => redirectMock(...args),
}));

vi.mock("@/server/supabase", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser },
    storage: { from: () => ({ remove: storageRemove }) },
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: recipesSelectMaybeSingle }),
      }),
      delete: () => ({ eq: recipesDelete }),
    }),
  })),
}));

beforeEach(() => {
  vi.clearAllMocks();
  getUser.mockResolvedValue({ data: { user: { id: "owner-1" } } });
  recipesDelete.mockResolvedValue({ error: null });
  storageRemove.mockResolvedValue({ error: null });
});

describe("deleteRecipe 許可マトリクス", () => {
  it("投稿者本人は削除できる", async () => {
    recipesSelectMaybeSingle.mockResolvedValue({
      data: { user_id: "owner-1", image_url: "owner-1/photo.jpg" },
    });

    await deleteRecipe("recipe-1");

    expect(storageRemove).toHaveBeenCalledWith(["owner-1/photo.jpg"]);
    expect(recipesDelete).toHaveBeenCalled();
    expect(redirectMock).toHaveBeenCalledWith("/");
  });

  it("他ユーザーは削除できない", async () => {
    recipesSelectMaybeSingle.mockResolvedValue({
      data: { user_id: "other-user", image_url: null },
    });

    await deleteRecipe("recipe-1");

    expect(recipesDelete).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("未ログインは削除できない", async () => {
    getUser.mockResolvedValue({ data: { user: null } });

    await deleteRecipe("recipe-1");

    expect(recipesSelectMaybeSingle).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
  });
});
