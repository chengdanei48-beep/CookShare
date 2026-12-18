import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/server/supabase";
import { logout } from "@/server/auth/logout";
import { getCalendarWeeks, shiftMonth } from "@/lib/calendar";
import { listRecipesByMonth } from "@/server/recipes/listByMonth";
import { searchRecipes } from "@/server/recipes/search";
import { listOtherUsers } from "@/server/profiles/listOthers";
import { getOwnNickname } from "@/server/profiles/getOwnNickname";
import OtherUsersList from "@/app/_components/OtherUsersList";

const WEEKDAY_LABELS = ["月", "火", "水", "木", "金", "土", "日"];

async function MyPage({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const params = await searchParams;

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;

  if (!user) {
    return null;
  }

  const now = new Date();
  const year = Number(params?.year) || now.getFullYear();
  const month = Number(params?.month) || now.getMonth() + 1;

  const weeks = getCalendarWeeks(year, month);
  const dayRecipes = await listRecipesByMonth(user.id, user.id, year, month);
  const prev = shiftMonth(year, month, -1);
  const next = shiftMonth(year, month, 1);

  const keyword = typeof params?.keyword === "string" ? params.keyword : "";
  const ingredient = typeof params?.ingredient === "string" ? params.ingredient : "";
  const hasSearchInput = keyword.trim() !== "" || ingredient.trim() !== "";
  const searchResults = hasSearchInput
    ? await searchRecipes(user.id, { keyword, ingredient })
    : null;
  const otherUsers = await listOtherUsers(user.id);
  const nickname = await getOwnNickname(user.id);

  return (
    <>
      <div className="card">
        <div className="topbar-row">
          <p>{nickname ?? user.email}でログイン中です</p>
          <form action={logout}>
            <button type="submit">ログアウト</button>
          </form>
        </div>
        <div className="nav-links">
          <Link href="/recipes/new" className="btn small">
            レシピを投稿する
          </Link>
          <Link href="/favorites">お気に入り一覧</Link>
          <Link href="/mood-search">気分診断検索</Link>
        </div>
      </div>

      <div className="card">
        <h2>
          {year}年{month}月
        </h2>
        <nav className="calendar-nav">
          <Link href={`/?year=${prev.year}&month=${prev.month}`}>◀ 前月</Link>{" "}
          <Link href={`/?year=${next.year}&month=${next.month}`}>翌月 ▶</Link>
        </nav>

        <table className="calendar-table">
          <thead>
            <tr>
              {WEEKDAY_LABELS.map((label) => (
                <th key={label}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week, weekIndex) => (
              <tr key={weekIndex}>
                {week.map((cell) => {
                  const day = cell.inCurrentMonth ? dayRecipes.get(cell.dateKey) : undefined;
                  return (
                    <td key={cell.dateKey}>
                      {day ? (
                        <Link
                          href={
                            day.recipes.length === 1
                              ? `/recipes/${day.recipes[0].id}`
                              : `/calendar/${cell.dateKey}`
                          }
                          className={day.viewed ? "viewed" : undefined}
                          aria-label={`${cell.day}日${day.viewed ? "(閲覧済み)" : "(投稿あり)"}`}
                        >
                          {cell.day}
                          <span className="calendar-mark" aria-hidden="true" />
                        </Link>
                      ) : (
                        <span className={cell.inCurrentMonth ? undefined : "other-month"}>
                          {cell.day}
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h2>レシピ検索</h2>
        <form>
          <label htmlFor="keyword">キーワード</label>
          <input id="keyword" name="keyword" type="text" defaultValue={keyword} />
          <label htmlFor="ingredient">材料</label>
          <input id="ingredient" name="ingredient" type="text" defaultValue={ingredient} />
          <button type="submit">検索</button>
        </form>

        {searchResults && (
          <ul className="search-results">
            {searchResults.length === 0 ? (
              <li>該当するレシピが見つかりませんでした</li>
            ) : (
              searchResults.map((recipe) => (
                <li key={recipe.id}>
                  <Link href={`/recipes/${recipe.id}`}>{recipe.title}</Link>
                </li>
              ))
            )}
          </ul>
        )}
      </div>

      <div className="card">
        <OtherUsersList users={otherUsers} />
      </div>
    </>
  );
}

export default function Home({ searchParams }: Partial<PageProps<"/">>) {
  return (
    <main>
      <h1>CookShare</h1>
      <Suspense fallback={null}>
        <MyPage searchParams={searchParams ?? Promise.resolve({})} />
      </Suspense>
    </main>
  );
}
