import { notFound } from "next/navigation";
import { createClient } from "@/server/supabase";
import { getRecipeForEdit } from "@/server/recipes/get";
import { updateRecipe } from "@/server/recipes/update";
import { deleteRecipe } from "@/server/recipes/delete";
import RecipeForm from "@/app/recipes/_components/RecipeForm";
import BackButton from "@/app/_components/BackButton";

export default async function EditRecipePage({ params }: PageProps<"/recipes/[id]/edit">) {
  const { id } = await params;
  const recipe = await getRecipeForEdit(id);
  if (!recipe) {
    notFound();
  }

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const isOwner = userData.user?.id === recipe.user_id;

  if (!isOwner) {
    return (
      <main>
        <h1>レシピ編集</h1>
        <p role="alert">このレシピを編集する権限がありません</p>
      </main>
    );
  }

  const boundUpdate = updateRecipe.bind(null, id);
  const boundDelete = deleteRecipe.bind(null, id);

  return (
    <main>
      <p>
        <BackButton />
      </p>
      <h1>レシピ編集</h1>
      <RecipeForm
        action={boundUpdate}
        submitLabel="保存する"
        initial={{
          title: recipe.title,
          postedDate: recipe.posted_at,
          cookingTime: recipe.cooking_time,
          calorie: recipe.calorie,
          reason: recipe.reason,
          ingredients: recipe.ingredients,
          steps: recipe.steps,
        }}
        deleteSlot={
          <form action={boundDelete}>
            <button type="submit" className="btn danger small">
              削除する
            </button>
          </form>
        }
      />
    </main>
  );
}
