import { test, expect, type Page } from "@playwright/test";
import { uniqueTestEmail, deleteTestUserByEmail } from "./helpers/testUsers";

let email: string | null = null;

test.afterEach(async () => {
  if (email) {
    await deleteTestUserByEmail(email);
    email = null;
  }
});

async function signUp(page: Page, testEmail: string, password: string) {
  await page.goto("/signup");
  await page.getByLabel("メールアドレス").fill(testEmail);
  await page.getByLabel("パスワード(8文字以上)").fill(password);
  await page.getByRole("button", { name: "登録する" }).click();
  await expect(page).toHaveURL("http://localhost:3000/");
}

test("「前回登録した料理」チェックで、自分の過去レシピが候補に表示される(F-009)", async ({ page }) => {
  const password = "password123";
  email = uniqueTestEmail("mood");
  await signUp(page, email, password);

  await page.getByRole("link", { name: "レシピを投稿する" }).click();
  await page.getByLabel("タイトル").fill("鶏むね肉のソテー");
  await page.getByLabel("材料名").fill("鶏むね肉");
  await page.getByLabel("手順1").fill("焼く");
  await page.getByRole("button", { name: "投稿する" }).click();
  await expect(page).toHaveURL(/\/recipes\/([^/]+)\/edit$/);

  await page.goto("/");
  await page.getByRole("link", { name: "気分診断検索" }).click();
  await expect(page).toHaveURL(/\/mood-search$/);

  await page.getByLabel("前回登録した料理").check();
  await page.getByRole("button", { name: "検索する" }).click();

  await expect(page.getByRole("link", { name: "鶏むね肉のソテー" })).toBeVisible();
  await page.getByRole("link", { name: "鶏むね肉のソテー" }).click();
  await expect(page).toHaveURL(/\/recipes\/[^/]+$/);
});

test("自分の過去レシピの候補を「決定」すると編集画面に移動し、投稿日を更新できる(F-009)", async ({
  page,
}) => {
  const password = "password123";
  email = uniqueTestEmail("moodDecideOwn");
  await signUp(page, email, password);

  await page.getByRole("link", { name: "レシピを投稿する" }).click();
  await page.getByLabel("タイトル").fill("豚肉の生姜焼き");
  await page.getByLabel("材料名").fill("豚肉");
  await page.getByLabel("手順1").fill("炒める");
  await page.getByLabel("投稿日").fill("2026-12-01");
  await page.getByRole("button", { name: "投稿する" }).click();
  await expect(page).toHaveURL(/\/recipes\/([^/]+)\/edit$/);

  await page.goto("/");
  await page.getByRole("link", { name: "気分診断検索" }).click();
  await page.getByLabel("前回登録した料理").check();
  await page.getByRole("button", { name: "検索する" }).click();

  await page.getByRole("link", { name: "決定(今日の投稿にする)" }).click();
  await expect(page).toHaveURL(/\/recipes\/[^/]+\/edit$/);
  await expect(page.getByLabel("投稿日")).toHaveValue("2026-12-01");

  const today = new Date().toISOString().slice(0, 10);
  await page.getByLabel("投稿日").fill(today);
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(page.getByText("保存しました")).toBeVisible();

  await page.goto("/");
  await expect(page.getByRole("link", { name: /\(投稿あり\)/ })).toBeVisible();
});

test("外部候補を「決定」するとタイトルが入力済みのレシピ投稿フォームに遷移する(F-009)", async ({
  page,
}) => {
  const password = "password123";
  email = uniqueTestEmail("moodDecideExternal");
  await signUp(page, email, password);

  await page.goto(
    "/recipes/new?title=" + encodeURIComponent("テスト外部レシピ") + "&source=external",
  );

  await expect(page.getByLabel("タイトル")).toHaveValue("テスト外部レシピ");
  await expect(page.getByText("気分診断検索の外部候補から選んだレシピです")).toBeVisible();
  await expect(page.getByLabel("この料理を選んだ理由")).toHaveValue(
    "気分診断検索(外部)で見つけたレシピです",
  );
});

test("何もチェックしないまま検索すると候補なしと表示される(F-009代替フロー)", async ({ page }) => {
  const password = "password123";
  email = uniqueTestEmail("moodEmpty");
  await signUp(page, email, password);

  await page.goto("/mood-search");
  await page.getByRole("button", { name: "検索する" }).click();

  await expect(page.getByText("候補が見つかりませんでした")).toBeVisible();
});
