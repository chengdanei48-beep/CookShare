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

export function validatePostedDate(value: string, todayDateKey: string): ValidationResult {
  if (value.trim() === "") {
    return { valid: false, error: "投稿日を入力してください" };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return { valid: false, error: "投稿日の形式が正しくありません" };
  }
  if (Number.isNaN(new Date(`${value}T00:00:00Z`).getTime())) {
    return { valid: false, error: "投稿日の形式が正しくありません" };
  }
  if (value > todayDateKey) {
    return { valid: false, error: "未来の日付は選択できません" };
  }
  return { valid: true };
}
