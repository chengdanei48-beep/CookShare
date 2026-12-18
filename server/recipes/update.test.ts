import { describe, expect, it, vi, beforeEach } from "vitest";
import { updateRecipe } from "./update";

const getUser = vi.fn();
const recipesSelectMaybeSingle = vi.fn();
const recipesUpdate = vi.fn();
const ingredientsDelete = vi.fn();
const stepsDelete = vi.fn();
const ingredientsInsert = vi.fn();
const stepsInsert = vi.fn();

vi.mock("@/server/supabase", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser },
    storage: { from: () => ({ upload: vi.fn() }) },
    from: (table: string) => {
      if (table === "recipes") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: recipesSelectMaybeSingle,
            }),
          }),
          update: (...args: unknown[]) => {
            recipesUpdate(...args);
            return { eq: async () => ({ error: null }) };
          },
        };
      }
      if (table === "ingredients") {
        return {
          delete: () => ({ eq: ingredientsDelete }),
          insert: (...args: unknown[]) => ingredientsInsert(...args),
        };
      }
      if (table === "steps") {
        return {
          delete: () => ({ eq: stepsDelete }),
          insert: (...args: unknown[]) => stepsInsert(...args),
        };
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
  getUser.mockResolvedValue({ data: { user: { id: "owner-1" } } });
  ingredientsDelete.mockResolvedValue({ error: null });
  stepsDelete.mockResolvedValue({ error: null });
  ingredientsInsert.mockResolvedValue({ error: null });
  stepsInsert.mockResolvedValue({ error: null });
});

const validForm = () =>
  formDataOf([
    ["title", "カレー(改)"],
    ["postedDate", "2020-01-01"],
    ["ingredientName", "にんじん"],
    ["step", "切る"],
  ]);

describe("updateRecipe 許可マトリクス", () => {
  it("投稿者本人は編集できる", async () => {
    recipesSelectMaybeSingle.mockResolvedValue({
      data: { user_id: "owner-1", image_url: null },
    });

    const result = await updateRecipe("recipe-1", null, validForm());

    expect(result).toEqual({ success: true });
    expect(recipesUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ title: "カレー(改)", posted_at: "2020-01-01" }),
    );
  });

  it("他ユーザーは編集できない", async () => {
    recipesSelectMaybeSingle.mockResolvedValue({
      data: { user_id: "other-user", image_url: null },
    });

    const result = await updateRecipe("recipe-1", null, validForm());

    expect(result).toEqual({ error: "このレシピを編集する権限がありません" });
    expect(recipesUpdate).not.toHaveBeenCalled();
  });

  it("存在しないレシピは編集できない", async () => {
    recipesSelectMaybeSingle.mockResolvedValue({ data: null });

    const result = await updateRecipe("missing", null, validForm());

    expect(result).toEqual({ error: "このレシピを編集する権限がありません" });
  });

  it("未ログインは編集できない", async () => {
    getUser.mockResolvedValue({ data: { user: null } });

    const result = await updateRecipe("recipe-1", null, validForm());

    expect(result).toEqual({ error: "このレシピを編集する権限がありません" });
    expect(recipesSelectMaybeSingle).not.toHaveBeenCalled();
  });

  it("入力検証エラーはSupabaseを呼ばずにエラーを返す", async () => {
    const result = await updateRecipe("recipe-1", null, formDataOf([["title", ""]]));
    expect(result).toEqual({ error: "タイトルは1〜100文字で入力してください" });
    expect(getUser).not.toHaveBeenCalled();
  });
});
