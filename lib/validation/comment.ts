import type { ValidationResult } from "./recipe";

const CONTENT_MAX_LENGTH = 280;

export function validateCommentContent(content: string): ValidationResult {
  if (content.length < 1 || content.length > CONTENT_MAX_LENGTH) {
    return { valid: false, error: "コメントは1〜280文字で入力してください" };
  }
  return { valid: true };
}

export function validateRating(rating: number): ValidationResult {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { valid: false, error: "評価は星1〜5で入力してください" };
  }
  return { valid: true };
}
