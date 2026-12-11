"use client";

import { useActionState } from "react";
import type { CommentActionState } from "@/server/comments/types";

type Props = {
  action: (prevState: CommentActionState, formData: FormData) => Promise<CommentActionState>;
};

export default function CommentForm({ action }: Props) {
  const [state, formAction, isPending] = useActionState(action, null);
  const error = state && "error" in state ? state.error : null;
  const posted = state && "success" in state && state.success;

  return (
    <form action={formAction}>
      <div>
        <label htmlFor="rating">評価</label>
        <select id="rating" name="rating" defaultValue="5" aria-invalid={error ? true : undefined}>
          {[5, 4, 3, 2, 1].map((value) => (
            <option key={value} value={value}>
              {"★".repeat(value)}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="content">コメント(1〜280文字)</label>
        <textarea
          id="content"
          name="content"
          maxLength={280}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "comment-form-error" : undefined}
        />
      </div>

      {error && (
        <p id="comment-form-error" role="alert">
          {error}
        </p>
      )}
      {posted && <p role="status">コメントを投稿しました</p>}

      <button type="submit" disabled={isPending}>
        投稿する
      </button>
    </form>
  );
}
