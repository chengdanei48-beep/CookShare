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
import BackButton from "@/app/_components/BackButton";

export default async function RecipeDetailPage({ params }: PageProps<"/recipes/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const [recipe, { data: userData }] = await Promise.all([
    getRecipeDetail(id),
    supabase.auth.getUser(),
  ]);
  if (!recipe) {
    notFound();
  }

  const userId = userData.user?.id;
  const isOwner = userId === recipe.user_id;

  let favorited = false;
  let likeInfo = null;
  if (userId) {
    const [, isFavoriteResult, likeInfoResult] = await Promise.all([
      recordRecipeView(userId, id),
      isFavorite(userId, id),
      isOwner ? Promise.resolve(null) : getLikeInfo(userId, id),
    ]);
    favorited = isFavoriteResult;
    likeInfo = likeInfoResult;
  } else if (!isOwner) {
    likeInfo = await getLikeInfo(null, id);
  }

  const addFavoriteForId = addFavorite.bind(null, id);
  const removeFavoriteForId = removeFavorite.bind(null, id);
  const addLikeForId = addLike.bind(null, id);
  const removeLikeForId = removeLike.bind(null, id);

  return (
    <main>
      <p>
        <BackButton />
      </p>
      <div className="card">
        {recipe.imageSignedUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={recipe.imageSignedUrl}
            alt={recipe.title}
            className="recipe-photo-img"
          />
        ) : (
          <div className="recipe-photo" aria-hidden="true">
            🍳
          </div>
        )}
        <h1>{recipe.title}</h1>
        <p>
          カロリー: {recipe.calorie != null ? `${recipe.calorie}kcal` : "未設定"} / 調理時間:{" "}
          {recipe.cooking_time != null ? `${recipe.cooking_time}分` : "未設定"}
        </p>
        {recipe.reason && <p>{recipe.reason}</p>}

        <div className="actions-row">
          {userId && (
            <form action={favorited ? removeFavoriteForId : addFavoriteForId}>
              <button type="submit" className="btn secondary small">
                {favorited ? "お気に入り解除" : "お気に入り登録"}
              </button>
            </form>
          )}

          {userId && likeInfo && (
            <form action={likeInfo.liked ? removeLikeForId : addLikeForId}>
              <button type="submit" className="btn secondary small">
                {likeInfo.liked ? "いいね済み" : "いいねする"}({likeInfo.count})
              </button>
            </form>
          )}

          {isOwner && (
            <Link href={`/recipes/${id}/edit`} className="btn small">
              編集する
            </Link>
          )}
        </div>
      </div>

      <div className="card">
        <h2>材料</h2>
        <ul>
          {recipe.ingredients.map((ingredient, index) => (
            <li key={index}>
              {ingredient.name}
              {ingredient.amount ? ` ${ingredient.amount}` : ""}
            </li>
          ))}
        </ul>
      </div>

      <div className="card">
        <h2>手順</h2>
        <ol>
          {recipe.steps.map((step) => (
            <li key={step.step_number}>{step.content}</li>
          ))}
        </ol>
      </div>

      <div className="card">
        <h2>コメント</h2>
        {recipe.comments.length === 0 ? (
          <p>コメントはまだありません</p>
        ) : (
          <ul className="comment-list">
            {recipe.comments.map((comment, index) => (
              <li key={index}>
                <div className="stars">評価: {"★".repeat(comment.rating)}</div>
                {comment.nickname && <span>{comment.nickname}</span>}
                {comment.content && <p>{comment.content}</p>}
              </li>
            ))}
          </ul>
        )}
        {userId && <CommentForm action={createComment.bind(null, id)} />}
      </div>
    </main>
  );
}
