import { test, expect } from "@playwright/test";
test("guest dashboard: missing Firebase is explicit, tasks remain available, no cloud upload", async ({
  page,
  request,
}) => {
  const posts: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/account") && r.method() !== "GET")
      posts.push(r.url());
  });
  await page.goto("/dashboard");
  await expect(
    page.getByRole("heading", { name: "وضع الزائر متاح", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "المتابعة باستخدام Google", exact: true }),
  ).toHaveCount(0);
  const response = await request.get("/api/account/attempts");
  expect(response.status()).toBe(401);
  expect(posts).toEqual([]);
  await page.getByRole("link", { name: "ابدأ كزائر", exact: true }).click();
  await expect(page).toHaveURL(/\/tracks$/);
});
