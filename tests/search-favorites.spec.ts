import { test, expect } from "@playwright/test";
import { uniqueTestEmail, deleteTestUserByEmail } from "./helpers/testUsers";

let createdEmail: string | null = null;

test.afterEach(async () => {
  if (createdEmail) {
    await deleteTestUserByEmail(createdEmail);
    createdEmail = null;
  }
});

async function signUpAndPostRecipe(
  page: import("@playwright/test").Page,
  email: string,
  password: string,
  title: string,
  ingredientName: string,
) {
  await page.goto("/signup");
  await page.getByLabel("メールアドレス").fill(email);
  await page.getByLabel("パスワード(8文字以上)").fill(password);
  await page.getByRole("button", { name: "登録する" }).click();
  await expect(page).toHaveURL("http://localhost:3000/");

  await page.getByRole("link", { name: "レシピを投稿する" }).click();
  await page.getByLabel("タイトル").fill(title);
  await page.getByLabel("材料名").fill(ingredientName);
  await page.getByLabel("手順1").fill("切る");
  await page.getByRole("button", { name: "投稿する" }).click();
  await expect(page).toHaveURL(/\/recipes\/[^/]+\/edit$/);
}

test("キーワード検索でタイトルに一致するレシピだけ表示する(F-004)", async ({ page }) => {
  const email = uniqueTestEmail("search");
  createdEmail = email;
  await signUpAndPostRecipe(page, email, "password123", "野菜カレー", "にんじん");

  await page.goto("/?keyword=カレー");
  await expect(page.getByRole("link", { name: "野菜カレー" })).toBeVisible();

  await page.goto("/?keyword=ラーメン");
  await expect(page.getByText("該当するレシピが見つかりませんでした")).toBeVisible();
});

test("レシピ詳細でお気に入り登録・解除ができ、一覧に反映される(F-005)", async ({ page }) => {
  const email = uniqueTestEmail("favorite");
  createdEmail = email;
  await signUpAndPostRecipe(page, email, "password123", "肉じゃが", "じゃがいも");

  await page.goto("/");
  await page.getByRole("link", { name: /\(投稿あり\)/ }).click();

  await page.getByRole("button", { name: "お気に入り登録" }).click();
  await expect(page.getByRole("button", { name: "お気に入り解除" })).toBeVisible();

  await page.goto("/favorites");
  await expect(page.getByRole("link", { name: "肉じゃが" })).toBeVisible();

  await page.getByRole("link", { name: "肉じゃが" }).click();
  await page.getByRole("button", { name: "お気に入り解除" }).click();
  await expect(page.getByRole("button", { name: "お気に入り登録" })).toBeVisible();

  await page.goto("/favorites");
  await expect(page.getByText("お気に入りはまだありません")).toBeVisible();
});
