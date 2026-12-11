import { describe, expect, it } from "vitest";
import { validateCommentContent, validateRating } from "./comment";

describe("validateCommentContent", () => {
  it("0文字は不正", () => {
    expect(validateCommentContent("")).toEqual({
      valid: false,
      error: "コメントは1〜280文字で入力してください",
    });
  });

  it("1文字(境界値)は正当", () => {
    expect(validateCommentContent("a")).toEqual({ valid: true });
  });

  it("280文字(境界値)は正当", () => {
    expect(validateCommentContent("a".repeat(280))).toEqual({ valid: true });
  });

  it("281文字(境界値+1)は不正", () => {
    expect(validateCommentContent("a".repeat(281)).valid).toBe(false);
  });
});

describe("validateRating", () => {
  it("0(範囲外)は不正", () => {
    expect(validateRating(0)).toEqual({
      valid: false,
      error: "評価は星1〜5で入力してください",
    });
  });

  it("1(境界値)は正当", () => {
    expect(validateRating(1)).toEqual({ valid: true });
  });

  it("5(境界値)は正当", () => {
    expect(validateRating(5)).toEqual({ valid: true });
  });

  it("6(範囲外)は不正", () => {
    expect(validateRating(6).valid).toBe(false);
  });

  it("整数以外は不正", () => {
    expect(validateRating(3.5).valid).toBe(false);
  });
});
