import { test, expect } from "@playwright/test";
import { uniqueTestEmail, deleteTestUserByEmail } from "./helpers/testUsers";

async function signUp(page: import("@playwright/test").Page, email: string, password: string) {
  await page.goto("/signup");
  await page.getByLabel("メールアドレス").fill(email);
  await page.getByLabel("パスワード(8文字以上)").fill(password);
  await page.getByRole("button", { name: "登録する" }).click();
  await expect(page).toHaveURL("http://localhost:3000/");
}

let createdEmail: string | null = null;

test.afterEach(async () => {
  if (createdEmail) {
    await deleteTestUserByEmail(createdEmail);
    createdEmail = null;
  }
});

test("レシピの新規投稿→編集→削除の基本フロー(F-002)", async ({ page }) => {
  const email = uniqueTestEmail("recipe");
  createdEmail = email;
  const password = "password123";
  await signUp(page, email, password);

  await page.getByRole("link", { name: "レシピを投稿する" }).click();
  await expect(page).toHaveURL(/\/recipes\/new$/);

  await page.getByLabel("タイトル").fill("野菜カレー");
  await page.getByLabel("材料名").fill("にんじん");
  await page.getByLabel("量").fill("1本");
  await page.getByLabel("手順1").fill("野菜を切る");
  await page.getByRole("button", { name: "投稿する" }).click();

  await expect(page).toHaveURL(/\/recipes\/[^/]+\/edit$/);
  await expect(page.getByLabel("タイトル")).toHaveValue("野菜カレー");

  await page.getByLabel("タイトル").fill("野菜カレー(改)");
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(page.getByText("保存しました")).toBeVisible();

  await page.getByRole("button", { name: "削除する" }).click();
  await expect(page).toHaveURL("http://localhost:3000/");
});

test("タイトル未入力ではエラーメッセージを表示する(F-002境界値)", async ({ page }) => {
  const email = uniqueTestEmail("recipe");
  createdEmail = email;
  const password = "password123";
  await signUp(page, email, password);

  await page.goto("/recipes/new");
  await page.getByLabel("材料名").fill("にんじん");
  await page.getByLabel("手順1").fill("切る");
  await page.getByRole("button", { name: "投稿する" }).click();

  await expect(page.getByText("タイトルは1〜100文字で入力してください")).toBeVisible();
  await expect(page).toHaveURL(/\/recipes\/new$/);
});
