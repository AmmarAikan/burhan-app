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
  const id = "44444444-4444-4444-8444-444444444444";
  const responses = await Promise.all([
    request.get("/api/account/attempts"),
    request.get("/api/account/profile"),
    request.get("/api/account/deletion"),
    request.delete("/api/account/deletion", {
      data: { confirmation: "حذف حسابي نهائيًا", consent: true },
    }),
    request.get("/api/account/attempts/" + id),
    request.post("/api/account/attempts", { data: {} }),
    request.patch("/api/account/profile", {
      data: { preference: "candidate" },
    }),
    request.delete("/api/account/attempts/" + id, { data: { revision: 1 } }),
  ]);
  for (const response of responses) {
    expect(response.status()).toBe(401);
    expect(await response.json()).toEqual({ error: "unauthenticated" });
    expect(response.headers()["cache-control"]).toContain("no-store");
  }
  expect(posts).toEqual([]);
  await page.getByRole("link", { name: "ابدأ كزائر", exact: true }).click();
  await expect(page).toHaveURL(/\/tracks$/);
});
