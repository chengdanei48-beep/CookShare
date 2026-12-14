import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/server/supabase";

export default async function DayRecipesPage({ params }: PageProps<"/calendar/[date]">) {
  const { date } = await params;

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) {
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
          <Link href="/" className="btn secondary">
            ← マイページへ戻る
          </Link>
        </p>
      </div>
    </main>
  );
}
