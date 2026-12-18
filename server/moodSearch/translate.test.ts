import { describe, it, expect, vi, afterEach } from "vitest";
import { translateToJapanese } from "./translate";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("translateToJapanese", () => {
  it("MyMemory APIの訳文を返す", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ responseData: { translatedText: "肉じゃが" } }),
        { status: 200 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await translateToJapanese("Niku Jaga");

    expect(result).toBe("肉じゃが");
    const calledUrl = new URL(fetchMock.mock.calls[0][0] as string);
    expect(calledUrl.searchParams.get("q")).toBe("Niku Jaga");
    expect(calledUrl.searchParams.get("langpair")).toBe("en|ja");
  });

  it("空文字の場合はAPIを呼ばず空文字を返す", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const result = await translateToJapanese("");

    expect(result).toBe("");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("APIがエラーを返した場合は元のテキストをそのまま返す(フォールバック)", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("", { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await translateToJapanese("Niku Jaga");

    expect(result).toBe("Niku Jaga");
  });

  it("訳文が空の場合は元のテキストをそのまま返す(フォールバック)", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ responseData: { translatedText: "" } }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await translateToJapanese("Niku Jaga");

    expect(result).toBe("Niku Jaga");
  });

  it("API呼び出しが失敗した場合は元のテキストをそのまま返す(呼び出し元を落とさない)", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("network error"));
    vi.stubGlobal("fetch", fetchMock);

    const result = await translateToJapanese("Niku Jaga");

    expect(result).toBe("Niku Jaga");
  });
});
