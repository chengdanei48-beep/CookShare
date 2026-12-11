import { test, expect } from "@playwright/test";

test("未ログイン時はトップページからログイン画面にリダイレクトされる", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "ログイン" })).toBeVisible();
});
