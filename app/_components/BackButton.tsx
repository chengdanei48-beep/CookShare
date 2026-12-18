"use client";

import { useRouter } from "next/navigation";

export default function BackButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="btn secondary small"
      onClick={() => {
        router.back();
        router.refresh();
      }}
    >
      ← 戻る
    </button>
  );
}
