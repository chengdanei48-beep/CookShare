// RLS/権限の手動検証スクリプト。
// Supabase SQL Editorでマイグレーション(RLSポリシー・GRANT)を適用した後の動作確認用。
// 実行: node --env-file=.env.local scripts/verify-rls.mjs
//
// 実際にuserA/userBの2ユーザーを作成し、本物のSupabase AuthのJWTでログインした上で
// RLSが意図どおりに働くか(非公開データが見えないか、他人のデータを更新・削除できないか等)を確認する。
// 終了後、作成したテストユーザー・レシピは自動的に削除される。
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !anonKey || !serviceKey) {
  console.error("必要な環境変数が不足しています (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY)");
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const results = [];
function record(name, pass, detail) {
  results.push({ name, pass, detail });
  console.log(`[${pass ? "PASS" : "FAIL"}] ${name}${detail ? " - " + detail : ""}`);
}

function randomPassword() {
  return "Test-" + Math.random().toString(36).slice(2) + "!1";
}

async function signInClient(email, password) {
  const client = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`signIn failed for ${email}: ${error.message}`);
  return client;
}

let userA, userB, recipeId, commentId;

try {
  const passA = randomPassword();
  const passB = randomPassword();
  const stamp = Date.now();

  const { data: createdA, error: errA } = await admin.auth.admin.createUser({
    email: `cookshare-rls-a-${stamp}@example.com`,
    password: passA,
    email_confirm: true,
  });
  if (errA) throw errA;
  userA = createdA.user;

  const { data: createdB, error: errB } = await admin.auth.admin.createUser({
    email: `cookshare-rls-b-${stamp}@example.com`,
    password: passB,
    email_confirm: true,
  });
  if (errB) throw errB;
  userB = createdB.user;

  record("テストユーザー作成 (userA/userB)", true);

  const clientA = await signInClient(userA.email, passA);
  const clientB = await signInClient(userB.email, passB);

  const { data: profileA, error: profileErr } = await admin
    .from("profiles")
    .select("id")
    .eq("id", userA.id)
    .maybeSingle();
  record("profiles自動作成 (userA)", !!profileA, profileErr?.message);

  const { data: recipe, error: recipeErr } = await clientA
    .from("recipes")
    .insert({ user_id: userA.id, title: "RLS検証用レシピ" })
    .select("id")
    .single();
  if (recipeErr) throw recipeErr;
  recipeId = recipe.id;
  record("userAのレシピ作成", true);

  const { error: favErr } = await clientA
    .from("favorites")
    .insert({ user_id: userA.id, recipe_id: recipeId });
  record("userAのfavorites作成", !favErr, favErr?.message);

  const { error: viewErr } = await clientA
    .from("recipe_views")
    .insert({ user_id: userA.id, recipe_id: recipeId });
  record("userAのrecipe_views作成", !viewErr, viewErr?.message);

  const { data: favFromB } = await clientB.from("favorites").select("*");
  record("userBからuserAのfavoritesが見えない", (favFromB ?? []).length === 0);

  const { data: viewsFromB } = await clientB.from("recipe_views").select("*");
  record("userBからuserAのrecipe_viewsが見えない", (viewsFromB ?? []).length === 0);

  const { data: updateResult } = await clientB
    .from("recipes")
    .update({ title: "ハイジャック" })
    .eq("id", recipeId)
    .select();
  record("userBはuserAのレシピをUPDATEできない", (updateResult ?? []).length === 0);

  const { data: deleteResult } = await clientB
    .from("recipes")
    .delete()
    .eq("id", recipeId)
    .select();
  record("userBはuserAのレシピをDELETEできない", (deleteResult ?? []).length === 0);

  const { data: stillExists, error: stillExistsErr } = await admin
    .from("recipes")
    .select("title")
    .eq("id", recipeId)
    .maybeSingle();
  record(
    "userAのレシピが改ざん・削除されていない",
    stillExists?.title === "RLS検証用レシピ",
    stillExistsErr?.message ?? `actual title: ${JSON.stringify(stillExists)}`,
  );

  const { data: comment, error: commentErr } = await clientB
    .from("comments")
    .insert({ recipe_id: recipeId, user_id: userB.id, content: "userBのコメント", rating: 5 })
    .select("id")
    .single();
  record("userBはcommentsをINSERTできる", !commentErr, commentErr?.message);
  commentId = comment?.id;

  const { error: likeErr } = await clientB
    .from("likes")
    .insert({ user_id: userB.id, recipe_id: recipeId });
  record("userBはlikesをINSERTできる", !likeErr, likeErr?.message);

  if (commentId) {
    const { data: deleteCommentResult } = await clientA
      .from("comments")
      .delete()
      .eq("id", commentId)
      .select();
    record("userAはuserBのコメントをDELETEできない", (deleteCommentResult ?? []).length === 0);
  }
} catch (e) {
  console.error("検証中に例外が発生しました:", e.message ?? e);
  record("例外なく完了", false, e.message ?? String(e));
} finally {
  if (recipeId) {
    await admin.from("recipes").delete().eq("id", recipeId);
  }
  if (userA?.id) await admin.auth.admin.deleteUser(userA.id);
  if (userB?.id) await admin.auth.admin.deleteUser(userB.id);
  console.log("クリーンアップ完了");
}

const failed = results.filter((r) => !r.pass);
console.log(`\n結果: ${results.length - failed.length}/${results.length} PASS`);
if (failed.length > 0) {
  console.log("FAILした項目:", failed.map((f) => f.name).join(", "));
  process.exitCode = 1;
}
