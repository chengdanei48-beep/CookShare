import { test, expect } from "@playwright/test";
import { uniqueTestEmail, deleteTestUserByEmail } from "./helpers/testUsers";

let createdEmail: string | null = null;

test.afterEach(async () => {
  if (createdEmail) {
    await deleteTestUserByEmail(createdEmail);
    createdEmail = null;
  }
});

test("新規登録→ログアウト→ログインの基本フロー(F-001)", async ({ page }) => {
  const email = uniqueTestEmail("auth");
  createdEmail = email;
  const password = "password123";

  await page.goto("/signup");
  await page.getByLabel("メールアドレス").fill(email);
  await page.getByLabel("パスワード(8文字以上)").fill(password);
  await page.getByRole("button", { name: "登録する" }).click();

  const nickname = email.split("@")[0];

  await expect(page).toHaveURL("http://localhost:3000/");
  await expect(page.getByText(`${nickname}でログイン中です`)).toBeVisible();

  await page.getByRole("button", { name: "ログアウト" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.getByLabel("メールアドレス").fill(email);
  await page.getByLabel("パスワード").fill(password);
  await page.getByRole("button", { name: "ログイン" }).click();

  await expect(page).toHaveURL("http://localhost:3000/");
  await expect(page.getByText(`${nickname}でログイン中です`)).toBeVisible();
});

test("メールアドレス重複時はエラーメッセージを表示する(F-001代替フロー)", async ({ page }) => {
  const email = uniqueTestEmail("auth");
  createdEmail = email;
  const password = "password123";

  await page.goto("/signup");
  await page.getByLabel("メールアドレス").fill(email);
  await page.getByLabel("パスワード(8文字以上)").fill(password);
  await page.getByRole("button", { name: "登録する" }).click();
  await expect(page).toHaveURL("http://localhost:3000/");

  await page.getByRole("button", { name: "ログアウト" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.goto("/signup");
  await page.getByLabel("メールアドレス").fill(email);
  await page.getByLabel("パスワード(8文字以上)").fill(password);
  await page.getByRole("button", { name: "登録する" }).click();

  await expect(page.getByText("このメールアドレスは既に登録されています")).toBeVisible();
});
