import { describe, expect, it, vi, beforeEach } from "vitest";
import { createRecipe } from "./create";

const redirectMock = vi.fn();
const getUser = vi.fn();
const storageUpload = vi.fn();
const recipesInsert = vi.fn();
const ingredientsInsert = vi.fn();
const stepsInsert = vi.fn();

vi.mock("next/navigation", () => ({
  redirect: (...args: unknown[]) => redirectMock(...args),
}));

vi.mock("@/server/supabase", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser },
    storage: { from: () => ({ upload: storageUpload }) },
    from: (table: string) => {
      if (table === "recipes") {
        return {
          insert: (...args: unknown[]) => {
            recipesInsert(...args);
            return {
              select: () => ({
                single: async () => ({ data: { id: "recipe-1" }, error: null }),
              }),
            };
          },
        };
      }
      if (table === "ingredients") {
        return { insert: (...args: unknown[]) => ingredientsInsert(...args) };
      }
      if (table === "steps") {
        return { insert: (...args: unknown[]) => stepsInsert(...args) };
      }
      throw new Error(`unexpected table: ${table}`);
    },
  })),
}));

function formDataOf(entries: [string, string][]) {
  const formData = new FormData();
  for (const [key, value] of entries) formData.append(key, value);
  return formData;
}

beforeEach(() => {
  vi.clearAllMocks();
  getUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
  ingredientsInsert.mockResolvedValue({ error: null });
  stepsInsert.mockResolvedValue({ error: null });
});

describe("createRecipe", () => {
  it("タイトル未入力はSupabaseを呼ばずにエラーを返す", async () => {
    const result = await createRecipe(null, formDataOf([["title", ""]]));
    expect(result).toEqual({ error: "タイトルは1〜100文字で入力してください" });
    expect(getUser).not.toHaveBeenCalled();
  });

  it("正しい入力でrecipes/ingredients/stepsにINSERTし、編集画面へリダイレクトする", async () => {
    const formData = formDataOf([
      ["title", "カレー"],
      ["postedDate", "2020-01-01"],
      ["ingredientName", "にんじん"],
      ["step", "切る"],
    ]);

    await createRecipe(null, formData);

    expect(recipesInsert).toHaveBeenCalledWith(
      expect.objectContaining({ user_id: "user-1", title: "カレー", posted_at: "2020-01-01" }),
    );
    expect(ingredientsInsert).toHaveBeenCalled();
    expect(stepsInsert).toHaveBeenCalled();
    expect(redirectMock).toHaveBeenCalledWith("/recipes/recipe-1/edit");
  });

  it("未ログインの場合は/loginへリダイレクトする", async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    const formData = formDataOf([
      ["title", "カレー"],
      ["postedDate", "2020-01-01"],
      ["ingredientName", "にんじん"],
      ["step", "切る"],
    ]);

    await createRecipe(null, formData);

    expect(redirectMock).toHaveBeenCalledWith("/login");
  });
});
