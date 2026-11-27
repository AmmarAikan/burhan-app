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
  const response = await request.head("/burhan-demo.mp4");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("video/mp4");
  await expect(
    page.getByRole("link", { name: "النسخة الأصلية الصامتة" }),
  ).toHaveAttribute("href", "/burhan-demo.mp4");
  const narratedResponse = await request.head("/burhan-demo-narrated.mp4");
  expect(narratedResponse.ok()).toBeTruthy();
  expect(narratedResponse.headers()["content-type"]).toContain("video/mp4");
  const captionsResponse = await request.get("/burhan-demo-ar.vtt");
  expect(captionsResponse.ok()).toBeTruthy();
  expect(await captionsResponse.text()).toMatch(/^WEBVTT/);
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
  await expect
    .poll(() =>
      video.evaluate(
        (element: HTMLVideoElement) => element.textTracks[0]?.cues?.length ?? 0,
      ),
    )
    .toBeGreaterThan(5);
  await expect
    .poll(() =>
      video.evaluate((element: HTMLVideoElement) => {
        const track = element.textTracks[0];
        return { language: track.language, kind: track.kind, mode: track.mode };
      }),
    )
    .toEqual({ language: "ar", kind: "captions", mode: "showing" });
  await expect
    .poll(() =>
      video.evaluate(
        (element: HTMLVideoElement) =>
          (
            element as HTMLVideoElement & {
              webkitAudioDecodedByteCount?: number;
            }
          ).webkitAudioDecodedByteCount ?? 0,
      ),
    )
    .toBeGreaterThan(0);
  await video.evaluate((element: HTMLVideoElement) => element.pause());
  await video.evaluate((element: HTMLVideoElement) => {
    element.currentTime = 43;
  });
  await expect
    .poll(() =>
      video.evaluate((element: HTMLVideoElement) => {
        const cue = element.textTracks[0]?.activeCues?.[0] as
          VTTCue | undefined;
        return cue?.text ?? "";
      }),
    )
    .toContain("سؤال متابعة مرتبط بقرار المرشح");
});
