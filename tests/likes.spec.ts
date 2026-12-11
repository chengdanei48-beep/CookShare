import { test, expect, type Page } from "@playwright/test";
import { uniqueTestEmail, deleteTestUserByEmail } from "./helpers/testUsers";

let emailA: string | null = null;
let emailB: string | null = null;

test.afterEach(async () => {
  if (emailA) {
    await deleteTestUserByEmail(emailA);
    emailA = null;
  }
  if (emailB) {
    await deleteTestUserByEmail(emailB);
    emailB = null;
  }
});

async function signUp(page: Page, email: string, password: string) {
  await page.goto("/signup");
  await page.getByLabel("メールアドレス").fill(email);
  await page.getByLabel("パスワード(8文字以上)").fill(password);
  await page.getByRole("button", { name: "登録する" }).click();
  await expect(page).toHaveURL("http://localhost:3000/");
}

async function postRecipe(page: Page, title: string, ingredientName: string) {
  await page.getByRole("link", { name: "レシピを投稿する" }).click();
  await page.getByLabel("タイトル").fill(title);
  await page.getByLabel("材料名").fill(ingredientName);
  await page.getByLabel("手順1").fill("切る");
  await page.getByRole("button", { name: "投稿する" }).click();
  await expect(page).toHaveURL(/\/recipes\/([^/]+)\/edit$/);
}

test("他ユーザーのレシピカレンダー(S-006)からレシピにいいねできる(F-010)", async ({ browser }) => {
  const password = "password123";
  emailA = uniqueTestEmail("likeA");
  emailB = uniqueTestEmail("likeB");

  const contextA = await browser.newContext();
  const pageA = await contextA.newPage();
  await signUp(pageA, emailA, password);
  await postRecipe(pageA, "鶏肉のから揚げ", "鶏肉");
  await contextA.close();

  const contextB = await browser.newContext();
  const pageB = await contextB.newPage();
  await signUp(pageB, emailB, password);

  // ニックネーム未指定時のフォールバック(handle_new_userトリガー)はメールアドレスの@前。
  const nicknameA = emailA.split("@")[0];
  await pageB.goto("/");
  await pageB.getByRole("link", { name: nicknameA }).click();

  await expect(pageB).toHaveURL(/\/users\/[^/]+$/);
  await pageB.getByRole("link", { name: /\(投稿あり\)/ }).click();

  await expect(pageB).toHaveURL(/\/recipes\/[^/]+$/);
  await expect(pageB.getByRole("link", { name: "編集する" })).toHaveCount(0);

  await pageB.getByRole("button", { name: /いいねする/ }).click();
  await expect(pageB.getByRole("button", { name: /いいね済み/ })).toBeVisible();
  await expect(pageB.getByRole("button", { name: /\(1\)/ })).toBeVisible();

  await pageB.getByRole("button", { name: /いいね済み/ }).click();
  await expect(pageB.getByRole("button", { name: /いいねする/ })).toBeVisible();
  await expect(pageB.getByRole("button", { name: /\(0\)/ })).toBeVisible();

  await contextB.close();
});

test("自分のレシピにはいいねボタンを表示しない(F-010代替フロー)", async ({ page }) => {
  emailA = uniqueTestEmail("likeOwner");
  const password = "password123";
  await signUp(page, emailA, password);
  await postRecipe(page, "野菜スープ", "キャベツ");

  await page.goto("/");
  await page.getByRole("link", { name: /\(投稿あり\)/ }).click();

  await expect(page.getByRole("button", { name: /いいね/ })).toHaveCount(0);
});
