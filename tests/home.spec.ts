import { test, expect } from "@playwright/test";

test("トップページにCookShareの見出しが表示される", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "CookShare" })).toBeVisible();
});
