import { describe, expect, it, vi, beforeEach } from "vitest";
import { createComment } from "./create";

const getUser = vi.fn();
const insert = vi.fn();

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/supabase", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser },
    from: () => ({ insert }),
  })),
}));

function formDataOf(entries: [string, string][]) {
  const formData = new FormData();
  for (const [key, value] of entries) {
    formData.append(key, value);
  }
  return formData;
}

beforeEach(() => {
  vi.clearAllMocks();
  getUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
  insert.mockResolvedValue({ error: null });
});

describe("createComment", () => {
  it("評価・コメントが正当な場合はcommentsにINSERTする", async () => {
    const result = await createComment(
      "recipe-1",
      null,
      formDataOf([
        ["rating", "5"],
        ["content", "おいしかったです"],
      ]),
    );
    expect(insert).toHaveBeenCalledWith({
      recipe_id: "recipe-1",
      user_id: "user-1",
      rating: 5,
      content: "おいしかったです",
    });
    expect(result).toEqual({ success: true });
  });

  it("コメントが281文字の場合はSupabaseを呼ばずエラーを返す", async () => {
    const result = await createComment(
      "recipe-1",
      null,
      formDataOf([
        ["rating", "5"],
        ["content", "a".repeat(281)],
      ]),
    );
    expect(insert).not.toHaveBeenCalled();
    expect(result).toEqual({ error: "コメントは1〜280文字で入力してください" });
  });

  it("評価が範囲外(6)の場合はSupabaseを呼ばずエラーを返す", async () => {
    const result = await createComment(
      "recipe-1",
      null,
      formDataOf([
        ["rating", "6"],
        ["content", "おいしかったです"],
      ]),
    );
    expect(insert).not.toHaveBeenCalled();
    expect(result).toEqual({ error: "評価は星1〜5で入力してください" });
  });

  it("未ログインの場合はSupabaseのINSERTを呼ばない", async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    const result = await createComment(
      "recipe-1",
      null,
      formDataOf([
        ["rating", "5"],
        ["content", "おいしかったです"],
      ]),
    );
    expect(insert).not.toHaveBeenCalled();
    expect(result).toBeNull();
  });

  it("INSERTが失敗した場合はエラーメッセージを返す", async () => {
    insert.mockResolvedValue({ error: { message: "db error" } });
    const result = await createComment(
      "recipe-1",
      null,
      formDataOf([
        ["rating", "5"],
        ["content", "おいしかったです"],
      ]),
    );
    expect(result).toEqual({ error: "コメントの投稿に失敗しました。時間をおいて再度お試しください" });
  });
});
