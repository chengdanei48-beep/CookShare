import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/server/supabase";
import { getRecipeDetail } from "@/server/recipes/getDetail";
import { recordRecipeView } from "@/server/recipeViews/record";
import { isFavorite } from "@/server/favorites/list";
import { addFavorite } from "@/server/favorites/add";
import { removeFavorite } from "@/server/favorites/remove";
import { createComment } from "@/server/comments/create";
import CommentForm from "@/app/recipes/_components/CommentForm";
import { getLikeInfo } from "@/server/likes/get";
import { addLike } from "@/server/likes/add";
import { removeLike } from "@/server/likes/remove";

export default async function RecipeDetailPage({ params }: PageProps<"/recipes/[id]">) {
  const { id } = await params;
  const recipe = await getRecipeDetail(id);
  if (!recipe) {
    notFound();
  }

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  const isOwner = userId === recipe.user_id;

  let favorited = false;
  if (userId) {
    await recordRecipeView(userId, id);
    favorited = await isFavorite(userId, id);
  }

  const likeInfo = isOwner ? null : await getLikeInfo(userId ?? null, id);

  const addFavoriteForId = addFavorite.bind(null, id);
  const removeFavoriteForId = removeFavorite.bind(null, id);
  const addLikeForId = addLike.bind(null, id);
  const removeLikeForId = removeLike.bind(null, id);

  return (
    <main>
      <h1>{recipe.title}</h1>

      {userId && (
        <form action={favorited ? removeFavoriteForId : addFavoriteForId}>
          <button type="submit">{favorited ? "お気に入り解除" : "お気に入り登録"}</button>
        </form>
      )}

      {userId && likeInfo && (
        <form action={likeInfo.liked ? removeLikeForId : addLikeForId}>
          <button type="submit">
            {likeInfo.liked ? "いいね済み" : "いいねする"}({likeInfo.count})
          </button>
        </form>
      )}

      {recipe.imageSignedUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={recipe.imageSignedUrl} alt={recipe.title} />
      )}

      <dl>
        <dt>カロリー</dt>
        <dd>{recipe.calorie != null ? `${recipe.calorie}kcal` : "未設定"}</dd>
        <dt>調理時間</dt>
        <dd>{recipe.cooking_time != null ? `${recipe.cooking_time}分` : "未設定"}</dd>
      </dl>

      <section>
        <h2>材料</h2>
        <ul>
          {recipe.ingredients.map((ingredient, index) => (
            <li key={index}>
              {ingredient.name}
              {ingredient.amount ? ` ${ingredient.amount}` : ""}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>手順</h2>
        <ol>
          {recipe.steps.map((step) => (
            <li key={step.step_number}>{step.content}</li>
          ))}
        </ol>
      </section>

      {recipe.reason && (
        <section>
          <h2>この料理を選んだ理由</h2>
          <p>{recipe.reason}</p>
        </section>
      )}

      <section>
        <h2>コメント</h2>
        {recipe.comments.length === 0 ? (
          <p>コメントはまだありません</p>
        ) : (
          <ul>
            {recipe.comments.map((comment, index) => (
              <li key={index}>
                <span>評価: {"★".repeat(comment.rating)}</span>
                {comment.nickname && <span> / {comment.nickname}</span>}
                {comment.content && <p>{comment.content}</p>}
              </li>
            ))}
          </ul>
        )}
        {userId && <CommentForm action={createComment.bind(null, id)} />}
      </section>

      {isOwner && <Link href={`/recipes/${id}/edit`}>編集する</Link>}
    </main>
  );
}
