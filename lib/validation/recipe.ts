export type ValidationResult = { valid: true } | { valid: false; error: string };

const TITLE_MAX_LENGTH = 100;
const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

export function validateTitle(title: string): ValidationResult {
  if (title.length < 1 || title.length > TITLE_MAX_LENGTH) {
    return { valid: false, error: "タイトルは1〜100文字で入力してください" };
  }
  return { valid: true };
}

export function validateImageSize(sizeInBytes: number): ValidationResult {
  if (sizeInBytes > IMAGE_MAX_BYTES) {
    return { valid: false, error: "画像は5MB以下にしてください" };
  }
  return { valid: true };
}

export type IngredientInput = { name: string; amount: string };

export function validateIngredients(ingredients: IngredientInput[]): ValidationResult {
  const hasAtLeastOne = ingredients.some((ingredient) => ingredient.name.trim().length > 0);
  if (!hasAtLeastOne) {
    return { valid: false, error: "材料を1つ以上入力してください" };
  }
  return { valid: true };
}

export function validateSteps(steps: string[]): ValidationResult {
  const hasAtLeastOne = steps.some((step) => step.trim().length > 0);
  if (!hasAtLeastOne) {
    return { valid: false, error: "手順を1つ以上入力してください" };
  }
  return { valid: true };
}
