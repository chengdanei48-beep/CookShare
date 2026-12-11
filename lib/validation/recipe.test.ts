import { describe, expect, it } from "vitest";
import { validateTitle, validateImageSize, validateIngredients, validateSteps } from "./recipe";

describe("validateTitle", () => {
  it("空文字は不正", () => {
    expect(validateTitle("")).toEqual({
      valid: false,
      error: "タイトルは1〜100文字で入力してください",
    });
  });

  it("1文字(境界値)は正当", () => {
    expect(validateTitle("a")).toEqual({ valid: true });
  });

  it("100文字(境界値)は正当", () => {
    expect(validateTitle("a".repeat(100))).toEqual({ valid: true });
  });

  it("101文字(境界値+1)は不正", () => {
    expect(validateTitle("a".repeat(101)).valid).toBe(false);
  });
});

describe("validateImageSize", () => {
  const FIVE_MB = 5 * 1024 * 1024;

  it("4.9MB相当は正当", () => {
    expect(validateImageSize(FIVE_MB - 1024 * 100)).toEqual({ valid: true });
  });

  it("5.0MB(境界値)は正当", () => {
    expect(validateImageSize(FIVE_MB)).toEqual({ valid: true });
  });

  it("5.0MB+1バイト(境界値+1)は不正", () => {
    expect(validateImageSize(FIVE_MB + 1)).toEqual({
      valid: false,
      error: "画像は5MB以下にしてください",
    });
  });
});

describe("validateIngredients", () => {
  it("0件は不正", () => {
    expect(validateIngredients([])).toEqual({
      valid: false,
      error: "材料を1つ以上入力してください",
    });
  });

  it("空白のみの行だけの場合は不正", () => {
    expect(validateIngredients([{ name: "  ", amount: "" }]).valid).toBe(false);
  });

  it("1件以上(名前あり)は正当", () => {
    expect(validateIngredients([{ name: "にんじん", amount: "1本" }])).toEqual({ valid: true });
  });
});

describe("validateSteps", () => {
  it("0件は不正", () => {
    expect(validateSteps([])).toEqual({
      valid: false,
      error: "手順を1つ以上入力してください",
    });
  });

  it("空白のみの行だけの場合は不正", () => {
    expect(validateSteps(["   "]).valid).toBe(false);
  });

  it("1件以上は正当", () => {
    expect(validateSteps(["野菜を切る"])).toEqual({ valid: true });
  });
});
