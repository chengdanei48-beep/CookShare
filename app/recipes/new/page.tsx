import { createRecipe } from "@/server/recipes/create";
import RecipeForm from "@/app/recipes/_components/RecipeForm";
import BackButton from "@/app/_components/BackButton";

export default function NewRecipePage() {
  return (
    <main>
      <p>
        <BackButton />
      </p>
      <h1>レシピ投稿</h1>
      <RecipeForm action={createRecipe} submitLabel="投稿する" />
    </main>
  );
}
