import { describe, it, expect, vi, afterEach } from "vitest";
import { fetchExternalCandidates } from "./rakuten";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchExternalCandidates", () => {
  it("appIdが未設定の場合は空配列を返す(APIを呼ばない)", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchExternalCandidates(["和食"], "");

    expect(result).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("キーワードに一致するカテゴリが無い場合は空配列を返す", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ result: { large: [], medium: [{ categoryId: "1", categoryName: "洋食" }], small: [] } }),
        { status: 200 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchExternalCandidates(["和食"], "dummy-app-id");

    expect(result).toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("キーワードに一致するカテゴリのランキングを正規化して返す", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            result: { large: [], medium: [{ categoryId: "10", categoryName: "和食" }], small: [] },
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            result: [
              { recipeId: "100", recipeTitle: "肉じゃが", recipeUrl: "https://recipe.rakuten.co.jp/100" },
              { recipeId: "101", recipeTitle: "煮物", recipeUrl: "https://recipe.rakuten.co.jp/101" },
            ],
          }),
          { status: 200 },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchExternalCandidates(["和食"], "dummy-app-id");

    expect(result).toEqual([
      { source: "external", id: "100", title: "肉じゃが", url: "https://recipe.rakuten.co.jp/100" },
      { source: "external", id: "101", title: "煮物", url: "https://recipe.rakuten.co.jp/101" },
    ]);
  });

  it("API呼び出しが失敗した場合は空配列を返す(呼び出し元を落とさない)", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("network error"));
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchExternalCandidates(["和食"], "dummy-app-id");

    expect(result).toEqual([]);
  });
});
