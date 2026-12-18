import { describe, expect, it, vi, beforeEach } from "vitest";
import { getOwnNickname } from "./getOwnNickname";

const single = vi.fn();

vi.mock("@/server/supabase", () => ({
  createClient: vi.fn(async () => ({
    from: () => ({
      select: () => ({ eq: () => ({ single }) }),
    }),
  })),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("getOwnNickname", () => {
  it("自分のnicknameを返す", async () => {
    single.mockResolvedValue({ data: { nickname: "あさひ" }, error: null });
    const result = await getOwnNickname("u1");
    expect(result).toBe("あさひ");
  });

  it("profileが見つからない場合はnullを返す", async () => {
    single.mockResolvedValue({ data: null, error: null });
    const result = await getOwnNickname("u1");
    expect(result).toBeNull();
  });
});
