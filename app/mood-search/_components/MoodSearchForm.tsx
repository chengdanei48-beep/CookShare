"use client";

import { useState } from "react";
import Link from "next/link";
import type { Cuisine, MainIngredient, MoodSearchInput } from "@/lib/moodSearch";
import { paginateCandidates } from "@/lib/moodSearch";

type Candidate = { source: "own" | "external"; id: string; title: string; url: string };

const INITIAL_INPUT: MoodSearchInput = {
  wantsPreviousRecipes: false,
  wantsHearty: false,
  hasNoAppetite: false,
  calorieLimit: null,
  cuisine: null,
  wantsRich: false,
  mainIngredient: null,
};

export default function MoodSearchForm() {
  const [input, setInput] = useState<MoodSearchInput>(INITIAL_INPUT);
  const [dietChecked, setDietChecked] = useState(false);
  const [candidates, setCandidates] = useState<Candidate[] | null>(null);
  const [page, setPage] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/mood-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!response.ok) {
        setError("検索条件が正しくありません");
        setCandidates(null);
        return;
      }
      const data = (await response.json()) as { candidates: Candidate[] };
      setCandidates(data.candidates);
      setPage(0);
    } finally {
      setIsLoading(false);
    }
  }

  const { items, hasMore } = candidates ? paginateCandidates(candidates, page) : { items: [], hasMore: false };

  return (
    <>
      <form onSubmit={handleSubmit}>
        <div className="checkbox-group">
          <label>
            <input
              type="checkbox"
              checked={input.wantsPreviousRecipes}
              onChange={(e) => setInput({ ...input, wantsPreviousRecipes: e.target.checked })}
            />
            前回登録した料理
          </label>
          <label>
            <input
              type="checkbox"
              checked={input.wantsHearty}
              onChange={(e) => setInput({ ...input, wantsHearty: e.target.checked })}
            />
            モリモリ食べたい
          </label>
          <label>
            <input
              type="checkbox"
              checked={input.hasNoAppetite}
              onChange={(e) => setInput({ ...input, hasNoAppetite: e.target.checked })}
            />
            食欲が出ない
          </label>
          <label>
            <input
              type="checkbox"
              checked={dietChecked}
              onChange={(e) => {
                setDietChecked(e.target.checked);
                setInput({ ...input, calorieLimit: e.target.checked ? input.calorieLimit ?? 0 : null });
              }}
            />
            ダイエット(カロリー制限)
          </label>
          <label>
            <input
              type="checkbox"
              checked={input.wantsRich}
              onChange={(e) => setInput({ ...input, wantsRich: e.target.checked })}
            />
            こってり系
          </label>
        </div>
        {dietChecked && (
          <label>
            上限値(kcal)
            <input
              type="number"
              min={0}
              value={input.calorieLimit ?? 0}
              onChange={(e) => setInput({ ...input, calorieLimit: Number(e.target.value) })}
            />
          </label>
        )}
        <fieldset>
          <legend>和食/洋食/中華</legend>
          <div className="checkbox-group">
            {(["japanese", "western", "chinese"] as Cuisine[]).map((value) => (
              <label key={value}>
                <input
                  type="radio"
                  name="cuisine"
                  checked={input.cuisine === value}
                  onChange={() => setInput({ ...input, cuisine: value })}
                />
                {{ japanese: "和食", western: "洋食", chinese: "中華" }[value]}
              </label>
            ))}
            <label>
              <input
                type="radio"
                name="cuisine"
                checked={input.cuisine === null}
                onChange={() => setInput({ ...input, cuisine: null })}
              />
              指定なし
            </label>
          </div>
        </fieldset>
        <fieldset>
          <legend>肉/魚</legend>
          <div className="checkbox-group">
            {(["meat", "fish"] as MainIngredient[]).map((value) => (
              <label key={value}>
                <input
                  type="radio"
                  name="mainIngredient"
                  checked={input.mainIngredient === value}
                  onChange={() => setInput({ ...input, mainIngredient: value })}
                />
                {{ meat: "肉", fish: "魚" }[value]}
              </label>
            ))}
            <label>
              <input
                type="radio"
                name="mainIngredient"
                checked={input.mainIngredient === null}
                onChange={() => setInput({ ...input, mainIngredient: null })}
              />
              指定なし
            </label>
          </div>
        </fieldset>
        <p>
          <button type="submit" disabled={isLoading} className="btn">
            検索する
          </button>
        </p>
      </form>

      {error && <p role="alert">{error}</p>}

      {candidates && (
        <section>
          <h2>候補</h2>
          {candidates.length === 0 ? (
            <p>候補が見つかりませんでした</p>
          ) : (
            <>
              <ul className="candidate-list">
                {items.map((candidate) => (
                  <li key={`${candidate.source}-${candidate.id}`}>
                    {candidate.source === "own" ? (
                      <a href={candidate.url} className="candidate-card">
                        {candidate.title}
                      </a>
                    ) : (
                      <a
                        href={candidate.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="candidate-card"
                      >
                        {candidate.title}
                      </a>
                    )}
                    {candidate.source === "own" ? (
                      <Link href={`/recipes/${candidate.id}/edit`} className="btn secondary small">
                        決定(今日の投稿にする)
                      </Link>
                    ) : (
                      <Link
                        href={`/recipes/new?title=${encodeURIComponent(candidate.title)}&source=external`}
                        className="btn secondary small"
                      >
                        決定(この内容で投稿する)
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="btn secondary small"
                disabled={!hasMore}
                onClick={() => setPage(page + 1)}
              >
                他の候補
              </button>
              {!hasMore && <p>他に候補はありません</p>}
            </>
          )}
        </section>
      )}
    </>
  );
}
