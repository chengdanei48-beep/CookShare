import { describe, expect, it } from "vitest";
import { validateEmail, validateNickname, validatePassword } from "./auth";

describe("validateEmail", () => {
  it("空文字は不正", () => {
    expect(validateEmail("")).toEqual({
      valid: false,
      error: "メールアドレスの形式が正しくありません",
    });
  });

  it("@を含まない文字列は不正", () => {
    expect(validateEmail("example.com").valid).toBe(false);
  });

  it("@の後に.を含まない文字列は不正", () => {
    expect(validateEmail("user@example").valid).toBe(false);
  });

  it("標準的な形式は正当", () => {
    expect(validateEmail("user@example.com")).toEqual({ valid: true });
  });
});

describe("validatePassword", () => {
  it("7文字(境界値-1)は不正", () => {
    expect(validatePassword("a".repeat(7))).toEqual({
      valid: false,
      error: "パスワードは8文字以上で入力してください",
    });
  });

  it("8文字(境界値)は正当", () => {
    expect(validatePassword("a".repeat(8))).toEqual({ valid: true });
  });

  it("9文字(境界値+1)は正当", () => {
    expect(validatePassword("a".repeat(9)).valid).toBe(true);
  });

  it("空文字は不正", () => {
    expect(validatePassword("").valid).toBe(false);
  });
});

describe("validateNickname", () => {
  it("空文字は正当(任意項目)", () => {
    expect(validateNickname("")).toEqual({ valid: true });
  });

  it("50文字(境界値)は正当", () => {
    expect(validateNickname("a".repeat(50))).toEqual({ valid: true });
  });

  it("51文字(境界値+1)は不正", () => {
    expect(validateNickname("a".repeat(51))).toEqual({
      valid: false,
      error: "ニックネームは50文字以内で入力してください",
    });
  });
});
