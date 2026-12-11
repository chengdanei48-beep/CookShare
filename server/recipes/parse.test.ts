import { describe, expect, it } from "vitest";
import { parseRecipeForm } from "./parse";

function formDataOf(entries: [string, string | File][]) {
  const formData = new FormData();
  for (const [key, value] of entries) {
    formData.append(key, value);
  }
  return formData;
}

describe("parseRecipeForm", () => {
  it("タイトル未入力はエラー", () => {
    const result = parseRecipeForm(
      formDataOf([
        ["title", ""],
        ["ingredientName", "にんじん"],
        ["step", "切る"],
      ]),
    );
    expect(result).toEqual({ ok: false, error: "タイトルは1〜100文字で入力してください" });
  });

  it("材料が0件(空行のみ)はエラー", () => {
    const result = parseRecipeForm(
      formDataOf([
        ["title", "カレー"],
        ["ingredientName", "  "],
        ["step", "切る"],
      ]),
    );
    expect(result).toEqual({ ok: false, error: "材料を1つ以上入力してください" });
  });

  it("手順が0件(空行のみ)はエラー", () => {
    const result = parseRecipeForm(
      formDataOf([
        ["title", "カレー"],
        ["ingredientName", "にんじん"],
        ["step", "  "],
      ]),
    );
    expect(result).toEqual({ ok: false, error: "手順を1つ以上入力してください" });
  });

  it("5MBを超える画像はエラー", () => {
    const bigFile = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "big.jpg", {
      type: "image/jpeg",
    });
    const formData = formDataOf([
      ["title", "カレー"],
      ["ingredientName", "にんじん"],
      ["step", "切る"],
    ]);
    formData.set("image", bigFile);
    const result = parseRecipeForm(formData);
    expect(result).toEqual({ ok: false, error: "画像は5MB以下にしてください" });
  });

  it("正しい入力は解析結果を返す", () => {
    const result = parseRecipeForm(
      formDataOf([
        ["title", "カレー"],
        ["cookingTime", "30"],
        ["calorie", "500"],
        ["reason", "簡単だから"],
        ["ingredientName", "にんじん"],
        ["ingredientAmount", "1本"],
        ["ingredientName", "  "],
        ["step", "野菜を切る"],
        ["step", "煮込む"],
      ]),
    );
    expect(result).toEqual({
      ok: true,
      data: {
        title: "カレー",
        cookingTime: 30,
        calorie: 500,
        reason: "簡単だから",
        ingredients: [{ name: "にんじん", amount: "1本" }],
        steps: ["野菜を切る", "煮込む"],
        image: null,
      },
    });
  });

  it("調理時間・カロリー未入力はnullになる", () => {
    const result = parseRecipeForm(
      formDataOf([
        ["title", "カレー"],
        ["ingredientName", "にんじん"],
        ["step", "切る"],
      ]),
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.cookingTime).toBeNull();
      expect(result.data.calorie).toBeNull();
      expect(result.data.reason).toBeNull();
    }
  });
});
