import { test, expect } from "@playwright/test";
import { uniqueTestEmail, deleteTestUserByEmail } from "./helpers/testUsers";

let createdEmail: string | null = null;

test.afterEach(async () => {
  if (createdEmail) {
    await deleteTestUserByEmail(createdEmail);
    createdEmail = null;
  }
});

test("レシピ投稿後、マイページのカレンダーから詳細を表示し閲覧済みになる(F-003)", async ({
  page,
}) => {
  const email = uniqueTestEmail("calendar");
  createdEmail = email;
  const password = "password123";

  await page.goto("/signup");
  await page.getByLabel("メールアドレス").fill(email);
  await page.getByLabel("パスワード(8文字以上)").fill(password);
  await page.getByRole("button", { name: "登録する" }).click();
  await expect(page).toHaveURL("http://localhost:3000/");

  await page.getByRole("link", { name: "レシピを投稿する" }).click();
  await page.getByLabel("タイトル").fill("肉じゃが");
  await page.getByLabel("材料名").fill("じゃがいも");
  await page.getByLabel("手順1").fill("切る");
  await page.getByRole("button", { name: "投稿する" }).click();
  await expect(page).toHaveURL(/\/recipes\/[^/]+\/edit$/);

  await page.goto("/");
  const todayMark = page.getByRole("link", { name: /\(投稿あり\)/ });
  await expect(todayMark).toBeVisible();
  await todayMark.click();

  await expect(page.getByRole("heading", { name: "肉じゃが" })).toBeVisible();
  await expect(page.getByText("じゃがいも")).toBeVisible();
  await expect(page.getByText("切る")).toBeVisible();
  await expect(page.getByRole("link", { name: "編集する" })).toBeVisible();

  await page.goto("/");
  await expect(page.getByRole("link", { name: /\(閲覧済み\)/ })).toBeVisible();
});
