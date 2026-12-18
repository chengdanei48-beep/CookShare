"use client";

import { useActionState, useState } from "react";
import type { RecipeActionState } from "@/server/recipes/types";
import { validateImageSize } from "@/lib/validation/recipe";

export type RecipeFormInitial = {
  title: string;
  postedDate?: string;
  cookingTime: number | null;
  calorie: number | null;
  reason: string | null;
  ingredients: { name: string; amount: string | null }[];
  steps: { step_number: number; content: string }[];
};

type Props = {
  action: (prevState: RecipeActionState, formData: FormData) => Promise<RecipeActionState>;
  initial?: RecipeFormInitial;
  submitLabel: string;
  deleteSlot?: React.ReactNode;
};

export default function RecipeForm({ action, initial, submitLabel, deleteSlot }: Props) {
  const [state, formAction, isPending] = useActionState(action, null);
  const [ingredients, setIngredients] = useState(
    initial?.ingredients.length
      ? initial.ingredients.map((i) => ({ name: i.name, amount: i.amount ?? "" }))
      : [{ name: "", amount: "" }],
  );
  const [steps, setSteps] = useState<string[]>(
    initial?.steps.length ? initial.steps.map((s) => s.content) : [""],
  );
  const [imageError, setImageError] = useState<string | null>(null);

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      setImageError(null);
      return;
    }
    const result = validateImageSize(file.size);
    if (!result.valid) {
      setImageError(result.error);
      e.target.value = "";
      return;
    }
    setImageError(null);
  }

  const error = (state && "error" in state ? state.error : null) ?? imageError;
  const saved = state && "success" in state && state.success;

  const now = new Date();
  const todayDateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate(),
  ).padStart(2, "0")}`;

  return (
    <div className="card">
      <form action={formAction}>
        <div>
          <label htmlFor="title">タイトル</label>
          <input
            id="title"
            name="title"
            type="text"
            maxLength={100}
            defaultValue={initial?.title}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "recipe-form-error" : undefined}
          />
        </div>

        <div>
          <label htmlFor="postedDate">投稿日</label>
          <input
            id="postedDate"
            name="postedDate"
            type="date"
            max={todayDateKey}
            defaultValue={initial?.postedDate ?? todayDateKey}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "recipe-form-error" : undefined}
          />
        </div>

        <fieldset>
          <legend>材料</legend>
          {ingredients.map((ingredient, index) => (
            <div className="ingredient-row" key={index}>
              <div>
                <label htmlFor={`ingredientName-${index}`}>材料名</label>
                <input
                  id={`ingredientName-${index}`}
                  name="ingredientName"
                  type="text"
                  defaultValue={ingredient.name}
                />
              </div>
              <div>
                <label htmlFor={`ingredientAmount-${index}`}>量</label>
                <input
                  id={`ingredientAmount-${index}`}
                  name="ingredientAmount"
                  type="text"
                  defaultValue={ingredient.amount}
                />
              </div>
            </div>
          ))}
          <button
            type="button"
            className="btn secondary small"
            onClick={() => setIngredients((prev) => [...prev, { name: "", amount: "" }])}
          >
            材料を追加
          </button>
        </fieldset>

        <fieldset>
          <legend>手順</legend>
          {steps.map((step, index) => (
            <div key={index}>
              <label htmlFor={`step-${index}`}>手順{index + 1}</label>
              <input id={`step-${index}`} name="step" type="text" defaultValue={step} />
            </div>
          ))}
          <button
            type="button"
            className="btn secondary small"
            onClick={() => setSteps((prev) => [...prev, ""])}
          >
            手順を追加
          </button>
        </fieldset>

        <div>
          <label htmlFor="cookingTime">調理時間(分)</label>
          <input
            id="cookingTime"
            name="cookingTime"
            type="number"
            min={0}
            defaultValue={initial?.cookingTime ?? ""}
          />
        </div>

        <div>
          <label htmlFor="calorie">カロリー(kcal、任意)</label>
          <input
            id="calorie"
            name="calorie"
            type="number"
            min={0}
            defaultValue={initial?.calorie ?? ""}
          />
        </div>

        <div>
          <label htmlFor="image">画像(5MB以下)</label>
          <input
            id="image"
            name="image"
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            aria-invalid={imageError ? true : undefined}
            aria-describedby={imageError ? "recipe-form-error" : undefined}
          />
        </div>

        <div>
          <label htmlFor="reason">この料理を選んだ理由</label>
          <textarea id="reason" name="reason" defaultValue={initial?.reason ?? ""} />
        </div>

        {error && (
          <p id="recipe-form-error" role="alert">
            {error}
          </p>
        )}
        {saved && <p role="status">保存しました</p>}

        <p>
          <button type="submit" disabled={isPending} className="btn">
            {submitLabel}
          </button>
        </p>
      </form>
      {deleteSlot}
    </div>
  );
}
