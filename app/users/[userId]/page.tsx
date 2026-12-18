import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/server/supabase";
import { getCalendarWeeks, shiftMonth } from "@/lib/calendar";
import { listRecipesByMonth } from "@/server/recipes/listByMonth";
import { listOtherUsers } from "@/server/profiles/listOthers";
import OtherUsersList from "@/app/_components/OtherUsersList";

const WEEKDAY_LABELS = ["月", "火", "水", "木", "金", "土", "日"];

export default async function OtherUserCalendarPage({
  params,
  searchParams,
}: PageProps<"/users/[userId]">) {
  const { userId } = await params;
  const query = await searchParams;

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const viewerId = userData.user?.id;
  if (!viewerId) {
    redirect("/login");
  }
  if (userId === viewerId) {
    redirect("/");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("nickname")
    .eq("id", userId)
    .maybeSingle();
  if (!profile) {
    notFound();
  }

  const now = new Date();
  const year = Number(query?.year) || now.getFullYear();
  const month = Number(query?.month) || now.getMonth() + 1;

  const weeks = getCalendarWeeks(year, month);
  const dayRecipes = await listRecipesByMonth(userId, viewerId, year, month);
  const prev = shiftMonth(year, month, -1);
  const next = shiftMonth(year, month, 1);
  const otherUsers = await listOtherUsers(viewerId);

  return (
    <main>
      <div className="card">
        <h1>{profile.nickname}さんのレシピカレンダー</h1>
        <p>
          <Link href="/" className="btn secondary">
            ← マイページへ
          </Link>
        </p>

        <h2>
          {year}年{month}月
        </h2>
        <nav className="calendar-nav">
          <Link href={`/users/${userId}?year=${prev.year}&month=${prev.month}`}>◀ 前月</Link>{" "}
          <Link href={`/users/${userId}?year=${next.year}&month=${next.month}`}>翌月 ▶</Link>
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
                              : `/users/${userId}/${cell.dateKey}`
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
        <OtherUsersList users={otherUsers} />
      </div>
    </main>
  );
}
