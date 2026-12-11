import { describe, expect, it, vi, beforeEach } from "vitest";
import { listOtherUsers } from "./listOthers";

const order = vi.fn();

vi.mock("@/server/supabase", () => ({
  createClient: vi.fn(async () => ({
    from: () => ({
      select: () => ({ neq: () => ({ order }) }),
    }),
  })),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("listOtherUsers", () => {
  it("自分以外のユーザー一覧(nickname昇順)を返す", async () => {
    order.mockResolvedValue({
      data: [
        { id: "u2", nickname: "あさひ" },
        { id: "u3", nickname: "ひろき" },
      ],
      error: null,
    });
    const result = await listOtherUsers("u1");
    expect(result).toEqual([
      { id: "u2", nickname: "あさひ" },
      { id: "u3", nickname: "ひろき" },
    ]);
  });

  it("他ユーザーがいない場合は空配列を返す", async () => {
    order.mockResolvedValue({ data: [], error: null });
    const result = await listOtherUsers("u1");
    expect(result).toEqual([]);
  });
});
