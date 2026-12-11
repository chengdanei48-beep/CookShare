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
) {
  await page.goto("/signup");
  await page.getByLabel("メールアドレス").fill(email);
  await page.getByLabel("パスワード(8文字以上)").fill(password);
  await page.getByRole("button", { name: "登録する" }).click();
  await expect(page).toHaveURL("http://localhost:3000/");

  await page.getByRole("link", { name: "レシピを投稿する" }).click();
  await page.getByLabel("タイトル").fill("野菜カレー");
  await page.getByLabel("材料名").fill("にんじん");
  await page.getByLabel("手順1").fill("切る");
  await page.getByRole("button", { name: "投稿する" }).click();
  await expect(page).toHaveURL(/\/recipes\/([^/]+)\/edit$/);
  const url = page.url();
  return url.match(/\/recipes\/([^/]+)\/edit$/)![1];
}

test("評価・コメントを投稿すると一覧に表示される(F-006)", async ({ page }) => {
  const email = uniqueTestEmail("comment");
  createdEmail = email;
  const recipeId = await signUpAndPostRecipe(page, email, "password123");

  await page.goto(`/recipes/${recipeId}`);
  await page.getByLabel("評価").selectOption("4");
  await page.getByLabel("コメント(1〜280文字)").fill("とても美味しかったです");
  await page.getByRole("button", { name: "投稿する" }).click();

  await expect(page.getByText("コメントを投稿しました")).toBeVisible();
  await expect(page.getByText("とても美味しかったです")).toBeVisible();
  await expect(page.getByText("評価: ★★★★")).toBeVisible();
});

test("コメント未入力ではエラーメッセージを表示する(F-006境界値)", async ({ page }) => {
  const email = uniqueTestEmail("comment");
  createdEmail = email;
  const recipeId = await signUpAndPostRecipe(page, email, "password123");

  await page.goto(`/recipes/${recipeId}`);
  await page.getByLabel("評価").selectOption("3");
  await page.getByRole("button", { name: "投稿する" }).click();

  await expect(page.getByText("コメントは1〜280文字で入力してください")).toBeVisible();
});
