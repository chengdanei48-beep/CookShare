import { describe, expect, it, vi, beforeEach } from "vitest";
import { getLikeInfo } from "./get";

let countResult: { count: number | null };
let likedResult: { data: { id: string } | null };

vi.mock("@/server/supabase", () => ({
  createClient: vi.fn(async () => ({
    from: () => ({
      select: (_columns: string, opts?: { count: string; head: boolean }) => {
        if (opts) {
          return { eq: () => Promise.resolve(countResult) };
        }
        return { eq: () => ({ eq: () => ({ maybeSingle: () => Promise.resolve(likedResult) }) }) };
      },
    }),
  })),
}));

beforeEach(() => {
  vi.clearAllMocks();
  countResult = { count: 0 };
  likedResult = { data: null };
});

describe("getLikeInfo", () => {
  it("件数0・未ログインの場合はliked falseで件数0を返す", async () => {
    const result = await getLikeInfo(null, "recipe-1");
    expect(result).toEqual({ count: 0, liked: false });
  });

  it("件数ありの場合はcountを返す", async () => {
    countResult = { count: 3 };
    const result = await getLikeInfo(null, "recipe-1");
    expect(result.count).toBe(3);
  });

  it("自分がいいね済みの場合はliked trueを返す", async () => {
    countResult = { count: 1 };
    likedResult = { data: { id: "like-1" } };
    const result = await getLikeInfo("user-1", "recipe-1");
    expect(result).toEqual({ count: 1, liked: true });
  });

  it("自分がいいねしていない場合はliked falseを返す", async () => {
    countResult = { count: 1 };
    likedResult = { data: null };
    const result = await getLikeInfo("user-1", "recipe-1");
    expect(result).toEqual({ count: 1, liked: false });
  });
});
