import { test, expect } from "@playwright/test";

test("الفيديو العام الحقيقي يحمّل ويعمل دون تسجيل دخول", async ({
  page,
  request,
}) => {
  await page.goto("/demo");
  await expect(page).toHaveTitle(/فيديو تشغيل بُرهان/);
  await expect(
    page.getByRole("heading", { name: "من أول قرار إلى تقرير الأدلة." }),
  ).toBeVisible();
  const response = await request.head("/burhan-demo.webm");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("video/webm");
  const video = page.locator("video");
  await video.evaluate((element: HTMLVideoElement) => element.play());
  await expect
    .poll(() =>
      video.evaluate((element: HTMLVideoElement) => element.currentTime),
    )
    .toBeGreaterThan(0.2);
  const duration = await video.evaluate(
    (element: HTMLVideoElement) => element.duration,
  );
  expect(duration).toBeGreaterThan(60);
  expect(duration).toBeLessThan(180);
  await video.evaluate((element: HTMLVideoElement) => element.pause());
});
