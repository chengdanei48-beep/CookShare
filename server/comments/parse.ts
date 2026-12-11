import { validateCommentContent, validateRating } from "@/lib/validation/comment";

export type ParsedCommentForm = { rating: number; content: string };

export type ParseResult = { ok: true; data: ParsedCommentForm } | { ok: false; error: string };

export function parseCommentForm(formData: FormData): ParseResult {
  const content = String(formData.get("content") ?? "");
  const rating = Number(formData.get("rating"));

  const ratingResult = validateRating(rating);
  if (!ratingResult.valid) return { ok: false, error: ratingResult.error };

  const contentResult = validateCommentContent(content);
  if (!contentResult.valid) return { ok: false, error: contentResult.error };

  return { ok: true, data: { rating, content } };
}
