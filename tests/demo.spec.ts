import { test, expect } from "@playwright/test";

test("الفيديو العام الحقيقي يحمّل ويعمل دون تسجيل دخول", async ({
  page,
  request,
}) => {
  await page.goto("/demo");
  await expect(page).toHaveTitle(/فيديو بُرهان 2.0/);
  await expect(
    page.getByRole("heading", { name: "بُرهان 2.0 — من المهارة إلى دليل." }),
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
  const video = page.getByLabel("العرض السابق لمحاكاة التسويق الرقمي", { exact: true });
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

test("BURHAN 2.0 overview: human narration, Arabic captions and seeking", async ({ page, request }) => {
  await page.goto("/demo");
  const response = await request.head("/burhan-overview-narrated.mp4");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("video/mp4");
  const video = page.getByLabel("فيديو بُرهان 2.0 بصوت بشري", { exact: true });
  await video.evaluate((v: HTMLVideoElement) => v.play());
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0.2);
  const metadata = await video.evaluate((v: HTMLVideoElement) => ({ duration: v.duration, width: v.videoWidth, height: v.videoHeight, captions: v.textTracks.length }));
  expect(metadata.duration).toBeGreaterThan(153);
  expect(metadata.duration).toBeLessThan(165);
  expect(metadata.width).toBe(1920);
  expect(metadata.height).toBe(1080);
  expect(metadata.captions).toBe(1);
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.textTracks[0]?.cues?.length ?? 0)).toBeGreaterThan(25);
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => (v as HTMLVideoElement & { webkitAudioDecodedByteCount?: number }).webkitAudioDecodedByteCount ?? 0)).toBeGreaterThan(0);
  await video.evaluate((v: HTMLVideoElement) => { v.pause(); v.currentTime = 130; });
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState)).toBeGreaterThanOrEqual(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.getByText("أدوات الشركات", { exact: false }).first()).toBeVisible();
});
