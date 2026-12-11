export type SearchableRecipe = {
  id: string;
  title: string;
  ingredientNames: string[];
};

export type SearchQuery = {
  keyword?: string;
  ingredient?: string;
};

export function filterRecipes<T extends SearchableRecipe>(
  recipes: T[],
  query: SearchQuery,
): T[] {
  const keyword = query.keyword?.trim().toLowerCase();
  const ingredient = query.ingredient?.trim().toLowerCase();

  return recipes.filter((recipe) => {
    const keywordMatch = !keyword || recipe.title.toLowerCase().includes(keyword);
    const ingredientMatch =
      !ingredient ||
      recipe.ingredientNames.some((name) => name.toLowerCase().includes(ingredient));
    return keywordMatch && ingredientMatch;
  });
}
