import { createRecipe } from "@/server/recipes/create";
import RecipeForm from "@/app/recipes/_components/RecipeForm";
import BackButton from "@/app/_components/BackButton";

export default async function NewRecipePage({
  searchParams,
}: PageProps<"/recipes/new">) {
  const params = await searchParams;
  const title = typeof params?.title === "string" ? params.title : "";
  const fromExternalSearch = params?.source === "external";

  return (
    <main>
      <p>
        <BackButton />
      </p>
      <h1>レシピ投稿</h1>
      {fromExternalSearch && (
        <p role="status">気分診断検索の外部候補から選んだレシピです。材料・手順を入力して投稿してください</p>
      )}
      <RecipeForm
        action={createRecipe}
        submitLabel="投稿する"
        initial={
          title
            ? {
                title,
                cookingTime: null,
                calorie: null,
                reason: fromExternalSearch
                  ? "気分診断検索(外部)で見つけたレシピです"
                  : null,
                ingredients: [],
                steps: [],
              }
            : undefined
        }
      />
    </main>
  );
}
