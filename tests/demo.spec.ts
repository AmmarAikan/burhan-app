import { test, expect } from "@playwright/test";

test("الفيديو العام الحقيقي يحمّل ويعمل دون تسجيل دخول", async ({
  page,
  request,
}) => {
  await page.goto("/demo");
  await expect(page).toHaveTitle(/بُرهان \| أثبت مهارتك بعملك — العرض الرسمي/);
  await expect(
    page.getByRole("heading", { name: "بُرهان | أثبت مهارتك بعملك", exact: true }),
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

test("official demo: on-demand media, four scenarios, audio and seeking", async ({ page, request }) => {
  const mediaRequests: string[] = [];
  page.on("request", (req) => {
    if (/\.mp4(?:\?|$)/.test(req.url())) mediaRequests.push(req.url());
  });
  await page.goto("/demo");
  const videos = page.locator("video");
  await expect(videos).toHaveCount(3);
  expect(await videos.evaluateAll((elements) => elements.map((entry) => {
    const element = entry as HTMLVideoElement;
    return {
    source: element.querySelector("source")?.getAttribute("src"),
    preload: element.preload, autoplay: element.autoplay, controls: element.controls,
    };
  }))).toEqual([
    { source: "/burhan-official-demo.mp4", preload: "none", autoplay: false, controls: true },
    { source: "/burhan-overview-narrated.mp4", preload: "none", autoplay: false, controls: true },
    { source: "/burhan-demo-narrated.mp4", preload: "none", autoplay: false, controls: true },
  ]);
  expect(mediaRequests).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const response = await request.get("/burhan-official-demo.mp4", { headers: { Range: "bytes=0-1023" } });
  expect(response.status()).toBe(206);
  expect(response.headers()["content-range"]).toBe("bytes 0-1023/7768335");
  expect(response.headers()["content-type"]).toContain("video/mp4");
  expect((await response.body()).length).toBe(1024);
  const captions = await request.get("/burhan-official-ar.vtt");
  expect(captions.ok()).toBe(true);
  expect(await captions.text()).toMatch(/^WEBVTT/);
  expect(await captions.text()).toContain("التجربة الرابعة");
  const poster = await request.get("/burhan-official-poster.jpg");
  expect(poster.ok()).toBe(true);
  expect(poster.headers()["content-type"]).toContain("image/jpeg");
  const video = page.getByLabel("العرض الرسمي لبُرهان — أربع تجارب عملية", { exact: true });
  await expect(video).toHaveAttribute("poster", "/burhan-official-poster.jpg");
  await video.evaluate((v: HTMLVideoElement) => v.play());
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0.2);
  const metadata = await video.evaluate((v: HTMLVideoElement) => ({ duration: v.duration, width: v.videoWidth, height: v.videoHeight }));
  expect(metadata.duration).toBeCloseTo(165.966667, 1);
  expect(metadata.width).toBe(1920);
  expect(metadata.height).toBe(1080);
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => (v as HTMLVideoElement & { webkitAudioDecodedByteCount?: number }).webkitAudioDecodedByteCount ?? 0)).toBeGreaterThan(0);
  await video.evaluate((v: HTMLVideoElement) => { v.pause(); v.volume = 0.4; v.currentTime = 140; });
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState)).toBeGreaterThanOrEqual(2);
  expect(await video.evaluate((v: HTMLVideoElement) => ({ paused: v.paused, time: v.currentTime, volume: v.volume }))).toEqual({ paused: true, time: 140, volume: 0.4 });
  await page.getByText("وصف نصي للجولة الرسمية", { exact: true }).click();
  await expect(page.getByText("في الأمن السيبراني يربط المحلل", { exact: false })).toBeVisible();
  await expect(page.getByRole("link", { name: "افتح الفيديو الرسمي مباشرة" })).toHaveAttribute("href", "/burhan-official-demo.mp4");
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
