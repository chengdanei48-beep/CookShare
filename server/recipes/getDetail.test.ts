import { describe, expect, it, vi, beforeEach } from "vitest";
import { getRecipeDetail } from "./getDetail";

const recipeMaybeSingle = vi.fn();
const ingredientsOrder = vi.fn();
const stepsOrder = vi.fn();
const commentsOrder = vi.fn();
const createSignedUrl = vi.fn();

vi.mock("@/server/supabase", () => ({
  createClient: vi.fn(async () => ({
    from: (table: string) => {
      if (table === "recipes") {
        return { select: () => ({ eq: () => ({ maybeSingle: recipeMaybeSingle }) }) };
      }
      if (table === "ingredients") {
        return { select: () => ({ eq: () => ({ order: ingredientsOrder }) }) };
      }
      if (table === "steps") {
        return { select: () => ({ eq: () => ({ order: stepsOrder }) }) };
      }
      if (table === "comments") {
        return { select: () => ({ eq: () => ({ order: commentsOrder }) }) };
      }
      throw new Error(`unexpected table: ${table}`);
    },
    storage: { from: () => ({ createSignedUrl }) },
  })),
}));

beforeEach(() => {
  vi.clearAllMocks();
  ingredientsOrder.mockResolvedValue({ data: [], error: null });
  stepsOrder.mockResolvedValue({ data: [], error: null });
  commentsOrder.mockResolvedValue({ data: [], error: null });
  createSignedUrl.mockResolvedValue({ data: { signedUrl: "https://signed.example/img.png" } });
});

describe("getRecipeDetail", () => {
  it("レシピが存在しない場合はnullを返す", async () => {
    recipeMaybeSingle.mockResolvedValue({ data: null, error: null });
    const result = await getRecipeDetail("missing-id");
    expect(result).toBeNull();
  });

  it("image_urlが無い場合は署名付きURLを取得しない", async () => {
    recipeMaybeSingle.mockResolvedValue({
      data: {
        id: "r1",
        user_id: "u1",
        title: "カレー",
        cooking_time: 30,
        calorie: 400,
        reason: null,
        image_url: null,
      },
      error: null,
    });

    const result = await getRecipeDetail("r1");

    expect(result?.imageSignedUrl).toBeNull();
    expect(createSignedUrl).not.toHaveBeenCalled();
  });

  it("image_urlがある場合は署名付きURLを取得する", async () => {
    recipeMaybeSingle.mockResolvedValue({
      data: {
        id: "r1",
        user_id: "u1",
        title: "カレー",
        cooking_time: 30,
        calorie: 400,
        reason: null,
        image_url: "u1/photo.png",
      },
      error: null,
    });

    const result = await getRecipeDetail("r1");

    expect(createSignedUrl).toHaveBeenCalledWith("u1/photo.png", 60 * 60);
    expect(result?.imageSignedUrl).toBe("https://signed.example/img.png");
  });

  it("コメントのprofilesがオブジェクト・配列どちらでもnicknameを取り出せる", async () => {
    recipeMaybeSingle.mockResolvedValue({
      data: {
        id: "r1",
        user_id: "u1",
        title: "カレー",
        cooking_time: null,
        calorie: null,
        reason: null,
        image_url: null,
      },
      error: null,
    });
    commentsOrder.mockResolvedValue({
      data: [
        { content: "美味しい", rating: 5, created_at: "2026-01-01", profiles: { nickname: "太郎" } },
        { content: "普通", rating: 3, created_at: "2026-01-02", profiles: [{ nickname: "花子" }] },
      ],
      error: null,
    });

    const result = await getRecipeDetail("r1");

    expect(result?.comments).toEqual([
      { content: "美味しい", rating: 5, created_at: "2026-01-01", nickname: "太郎" },
      { content: "普通", rating: 3, created_at: "2026-01-02", nickname: "花子" },
    ]);
  });
});
