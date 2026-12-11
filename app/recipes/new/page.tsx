import { createRecipe } from "@/server/recipes/create";
import RecipeForm from "@/app/recipes/_components/RecipeForm";

export default function NewRecipePage() {
  return (
    <main>
      <h1>レシピ投稿</h1>
      <RecipeForm action={createRecipe} submitLabel="投稿する" />
    </main>
  );
}
