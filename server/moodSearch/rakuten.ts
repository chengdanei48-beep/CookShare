export type ExternalCandidate = { source: "external"; id: string; title: string; url: string };

type RakutenCategory = { categoryId: string; categoryName: string };

type RakutenCategoryListResponse = {
  result?: { large?: RakutenCategory[]; medium?: RakutenCategory[]; small?: RakutenCategory[] };
};

type RakutenRankingResponse = {
  result?: { recipeId: string | number; recipeTitle: string; recipeUrl: string }[];
};

// TODO: 2026年中にapp.rakuten.co.jp→openapi.rakuten.co.jpへの変更情報あり。実装着手時に公式ドキュメントで再確認する(docs/tech-stack.md参照)。
const BASE_URL = process.env.RAKUTEN_RECIPE_API_BASE_URL ?? "https://app.rakuten.co.jp/services/api";
const TIMEOUT_MS = 5000;

async function fetchJson<T>(path: string, params: Record<string, string>): Promise<T | null> {
  const query = new URLSearchParams({ format: "json", ...params }).toString();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${BASE_URL}${path}?${query}`, { signal: controller.signal });
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function findMatchingCategory(categories: RakutenCategory[], keywords: string[]): RakutenCategory | null {
  return (
    categories.find((category) => keywords.some((keyword) => category.categoryName.includes(keyword))) ?? null
  );
}

export async function fetchExternalCandidates(
  keywords: string[],
  appId: string,
): Promise<ExternalCandidate[]> {
  if (!appId || keywords.length === 0) {
    return [];
  }

  const categoryList = await fetchJson<RakutenCategoryListResponse>("/Recipe/CategoryList/20170426", {
    applicationId: appId,
  });
  const categories = [
    ...(categoryList?.result?.large ?? []),
    ...(categoryList?.result?.medium ?? []),
    ...(categoryList?.result?.small ?? []),
  ];
  const matched = findMatchingCategory(categories, keywords);
  if (!matched) {
    return [];
  }

  const ranking = await fetchJson<RakutenRankingResponse>("/Recipe/CategoryRanking/20170426", {
    applicationId: appId,
    categoryId: matched.categoryId,
  });

  return (ranking?.result ?? []).map((recipe) => ({
    source: "external" as const,
    id: String(recipe.recipeId),
    title: recipe.recipeTitle,
    url: recipe.recipeUrl,
  }));
}
