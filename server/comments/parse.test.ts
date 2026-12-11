import { describe, expect, it } from "vitest";
import { parseCommentForm } from "./parse";

function formDataOf(entries: [string, string][]) {
  const formData = new FormData();
  for (const [key, value] of entries) {
    formData.append(key, value);
  }
  return formData;
}

describe("parseCommentForm", () => {
  it("評価未選択(0相当)はエラー", () => {
    const result = parseCommentForm(
      formDataOf([
        ["rating", "0"],
        ["content", "おいしかったです"],
      ]),
    );
    expect(result).toEqual({ ok: false, error: "評価は星1〜5で入力してください" });
  });

  it("評価が範囲外(6)はエラー", () => {
    const result = parseCommentForm(
      formDataOf([
        ["rating", "6"],
        ["content", "おいしかったです"],
      ]),
    );
    expect(result).toEqual({ ok: false, error: "評価は星1〜5で入力してください" });
  });

  it("コメント未入力はエラー", () => {
    const result = parseCommentForm(
      formDataOf([
        ["rating", "5"],
        ["content", ""],
      ]),
    );
    expect(result).toEqual({ ok: false, error: "コメントは1〜280文字で入力してください" });
  });

  it("コメントが281文字はエラー", () => {
    const result = parseCommentForm(
      formDataOf([
        ["rating", "5"],
        ["content", "a".repeat(281)],
      ]),
    );
    expect(result).toEqual({ ok: false, error: "コメントは1〜280文字で入力してください" });
  });

  it("評価1〜5・コメント1〜280文字は正当", () => {
    const result = parseCommentForm(
      formDataOf([
        ["rating", "4"],
        ["content", "おいしかったです"],
      ]),
    );
    expect(result).toEqual({ ok: true, data: { rating: 4, content: "おいしかったです" } });
  });
});
