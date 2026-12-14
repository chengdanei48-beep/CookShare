import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/server/supabase";

export default async function OtherUserDayRecipesPage({
  params,
}: PageProps<"/users/[userId]/[date]">) {
  const { userId, date } = await params;

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const viewerId = userData.user?.id;
  if (!viewerId) {
    redirect("/login");
  }

  const { data: recipes } = await supabase
    .from("recipes")
    .select("id, title")
    .eq("user_id", userId)
    .eq("posted_at", date)
    .order("created_at", { ascending: true });

  return (
    <main>
      <div className="card">
        <h1>{date}のレシピ</h1>
        <ul className="search-results">
          {(recipes ?? []).map((recipe) => (
            <li key={recipe.id}>
              <Link href={`/recipes/${recipe.id}`}>{recipe.title}</Link>
            </li>
          ))}
        </ul>
        <p>
          <Link href={`/users/${userId}`} className="btn secondary">
            ← カレンダーへ戻る
          </Link>
        </p>
      </div>
    </main>
  );
}
