import {
  validateTitle,
  validateImageSize,
  validateIngredients,
  validateSteps,
  validatePostedDate,
  type IngredientInput,
} from "@/lib/validation/recipe";

export type ParsedRecipeForm = {
  title: string;
  postedDate: string;
  cookingTime: number | null;
  calorie: number | null;
  reason: string | null;
  ingredients: IngredientInput[];
  steps: string[];
  image: File | null;
};

export type ParseResult = { ok: true; data: ParsedRecipeForm } | { ok: false; error: string };

function toNullableInt(value: FormDataEntryValue | null): number | null {
  const str = String(value ?? "").trim();
  if (str === "") return null;
  const num = Number(str);
  return Number.isFinite(num) ? num : null;
}

export function parseRecipeForm(formData: FormData, todayDateKey: string): ParseResult {
  const title = String(formData.get("title") ?? "");
  const postedDate = String(formData.get("postedDate") ?? "");
  const cookingTime = toNullableInt(formData.get("cookingTime"));
  const calorie = toNullableInt(formData.get("calorie"));
  const reason = String(formData.get("reason") ?? "").trim() || null;

  const ingredientNames = formData.getAll("ingredientName").map(String);
  const ingredientAmounts = formData.getAll("ingredientAmount").map(String);
  const ingredients: IngredientInput[] = ingredientNames
    .map((name, i) => ({ name: name.trim(), amount: (ingredientAmounts[i] ?? "").trim() }))
    .filter((ingredient) => ingredient.name.length > 0);

  const steps = formData
    .getAll("step")
    .map((step) => String(step).trim())
    .filter((step) => step.length > 0);

  const imageEntry = formData.get("image");
  const image = imageEntry instanceof File && imageEntry.size > 0 ? imageEntry : null;

  const titleResult = validateTitle(title);
  if (!titleResult.valid) return { ok: false, error: titleResult.error };

  const postedDateResult = validatePostedDate(postedDate, todayDateKey);
  if (!postedDateResult.valid) return { ok: false, error: postedDateResult.error };

  const ingredientsResult = validateIngredients(ingredientNames.map((name, i) => ({
    name,
    amount: ingredientAmounts[i] ?? "",
  })));
  if (!ingredientsResult.valid) return { ok: false, error: ingredientsResult.error };

  const stepsResult = validateSteps(formData.getAll("step").map(String));
  if (!stepsResult.valid) return { ok: false, error: stepsResult.error };

  if (image) {
    const imageResult = validateImageSize(image.size);
    if (!imageResult.valid) return { ok: false, error: imageResult.error };
  }

  return {
    ok: true,
    data: { title, postedDate, cookingTime, calorie, reason, ingredients, steps, image },
  };
}
