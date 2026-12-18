import { describe, it, expect, vi, afterEach } from "vitest";
import { fetchExternalCandidates } from "./spoonacular";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchExternalCandidates", () => {
  it("apiKeyが未設定の場合は空配列を返す(APIを呼ばない)", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchExternalCandidates(["Japanese"], [], "");

    expect(result).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("cuisines・includeIngredientsがともに空の場合は空配列を返す(APIを呼ばない)", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchExternalCandidates([], [], "dummy-api-key");

    expect(result).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("complexSearchのレスポンスを正規化して返す", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          results: [
            { id: 100, title: "肉じゃが風Teriyaki", sourceUrl: "https://example.com/100" },
            { id: 101, title: "Vegetable Stir Fry", spoonacularSourceUrl: "https://spoonacular.com/101" },
          ],
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchExternalCandidates(["Japanese"], ["meat"], "dummy-api-key");

    expect(result).toEqual([
      { source: "external", id: "100", title: "肉じゃが風Teriyaki", url: "https://example.com/100" },
      { source: "external", id: "101", title: "Vegetable Stir Fry", url: "https://spoonacular.com/101" },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const calledUrl = new URL(fetchMock.mock.calls[0][0] as string);
    expect(calledUrl.searchParams.get("apiKey")).toBe("dummy-api-key");
    expect(calledUrl.searchParams.get("cuisine")).toBe("Japanese");
    expect(calledUrl.searchParams.get("includeIngredients")).toBe("meat");
    expect(calledUrl.searchParams.has("query")).toBe(false);
  });

  it("includeIngredientsが複数ある場合はカンマ区切りで渡す", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ results: [] }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await fetchExternalCandidates([], ["meat", "fish"], "dummy-api-key");

    const calledUrl = new URL(fetchMock.mock.calls[0][0] as string);
    expect(calledUrl.searchParams.get("includeIngredients")).toBe("meat,fish");
    expect(calledUrl.searchParams.has("cuisine")).toBe(false);
  });

  it("API呼び出しが失敗した場合は空配列を返す(呼び出し元を落とさない)", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("network error"));
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchExternalCandidates(["Japanese"], [], "dummy-api-key");

    expect(result).toEqual([]);
  });
});
