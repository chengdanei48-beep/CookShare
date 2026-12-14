import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/server/supabase";
import { listFavorites } from "@/server/favorites/list";

export default async function FavoritesPage() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) {
    redirect("/login");
  }

  const favorites = await listFavorites(userId);

  return (
    <main>
      <div className="card">
        <h1>お気に入り一覧</h1>
        {favorites.length === 0 ? (
          <p>お気に入りはまだありません</p>
        ) : (
          <ul className="search-results">
            {favorites.map((recipe) => (
              <li key={recipe.id}>
                <Link href={`/recipes/${recipe.id}`}>{recipe.title}</Link>
              </li>
            ))}
          </ul>
        )}
        <p>
          <Link href="/" className="btn secondary">
            ← マイページへ戻る
          </Link>
        </p>
      </div>
    </main>
  );
}
