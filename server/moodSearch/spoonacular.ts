import { buildGoogleTranslateProxyUrl } from "@/lib/moodSearch";
import { translateToJapanese } from "./translate";

export type ExternalCandidate = { source: "external"; id: string; title: string; url: string };

type SpoonacularRecipe = {
  id: number | string;
  title: string;
  sourceUrl?: string;
  spoonacularSourceUrl?: string;
};

type SpoonacularComplexSearchResponse = {
  results?: SpoonacularRecipe[];
};

const BASE_URL = process.env.SPOONACULAR_API_BASE_URL ?? "https://api.spoonacular.com";
const TIMEOUT_MS = 5000;
const RESULT_COUNT = 5;

export async function fetchExternalCandidates(
  cuisines: string[],
  includeIngredients: string[],
  apiKey: string,
): Promise<ExternalCandidate[]> {
  if (!apiKey || (cuisines.length === 0 && includeIngredients.length === 0)) {
    return [];
  }

  const params = new URLSearchParams({
    apiKey,
    number: String(RESULT_COUNT),
    addRecipeInformation: "true",
  });
  if (cuisines.length > 0) {
    params.set("cuisine", cuisines.join(","));
  }
  if (includeIngredients.length > 0) {
    params.set("includeIngredients", includeIngredients.join(","));
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${BASE_URL}/recipes/complexSearch?${params.toString()}`, {
      signal: controller.signal,
    });
    if (!response.ok) {
      return [];
    }
    const data = (await response.json()) as SpoonacularComplexSearchResponse;
    return await Promise.all(
      (data.results ?? []).map(async (recipe) => ({
        source: "external" as const,
        id: String(recipe.id),
        title: await translateToJapanese(recipe.title),
        url: buildGoogleTranslateProxyUrl(recipe.sourceUrl ?? recipe.spoonacularSourceUrl ?? ""),
      })),
    );
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}
