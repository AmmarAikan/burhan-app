import { test, expect } from "@playwright/test";
import {
  loginDeletionSdk,
  loginDeletionEmulator,
  reauthDeletionEmulator,
  prepareDeletion,
  seedPendingDeletion,
  seedLocalPreservation,
  verifyLocalPreservation,
} from "./deletion-browser";
test.skip(
  process.env.RUN_FIREBASE_EMULATOR !== "true",
  "Local Firebase Auth/Firestore only",
);
test.beforeEach(async ({ page }) => {
  // Mobile Auth proactively initializes its external iframe loader. Make the
  // external-failure fixture deterministic BEFORE application initialization.
  await page.route("https://apis.google.com/**", (route) =>
    route.abort("internetdisconnected"),
  );
});
test.afterEach(async ({page},info)=>{
  if(info.status!==info.expectedStatus){
    const state=await page.locator('section[aria-label="حذف الحساب بالكامل"]').evaluate(e=>{
      const input=e.querySelector<HTMLInputElement>('input[type="checkbox"]');
      if(!input)return {missingCheckbox:true};
      const r=input.getBoundingClientRect(),label=input.closest('label')!;
      return {checked:input.checked,disabled:input.disabled,rect:r.toJSON(),labelRect:label.getBoundingClientRect().toJSON(),labelDisplay:getComputedStyle(label).display,hits:document.elementsFromPoint(r.x+r.width/2,r.y+r.height/2).slice(0,8).map(x=>({tag:x.tagName,cls:x.className,id:x.id,text:x.textContent?.slice(0,180)}))};
    }).catch(()=>({unavailable:true}));
    console.log('EMULATOR_ONLY_CONTROLS',JSON.stringify(state));
  }
});

test("deletion: official Emulator popup reauthentication can be canceled, then confirmed", async ({
  page,
}, info) => {
  test.skip(
    !process.env.CI,
    "Local Google loader connectivity is unavailable; CI exercises the genuine Emulator popup path.",
  );
  await page.unroute("https://apis.google.com/**");
  const email = `popup-delete-${info.project.name}-${Date.now()}@example.test`;
  await page.goto("/dashboard");
  await loginDeletionEmulator(page, email);
  await prepareDeletion(page);
  let deletes = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/api/account/deletion") && r.method() === "DELETE")
      deletes++;
  });
  const popup = page.waitForEvent("popup");
  await page
    .getByRole("button", { name: "طھط£ظƒظٹط¯ ظ‡ظˆظٹطھظٹ ظˆط­ط°ظپ ط­ط³ط§ط¨ظٹ ظ†ظ‡ط§ط¦ظٹظ‹ط§", exact: true })
    .click();
  const canceled = await popup;
  await canceled.getByText(email, { exact: true }).waitFor();
  await canceled.close();
  // Firebase PopupOperation polls closure every 2â€“10s and deliberately waits
  // another 8s for an in-flight auth event. The ordinary 10s assertion races
  // that documented SDK path; allow its 18s maximum plus scheduling margin.
  await expect(
    page.getByRole("alert").filter({ hasText: "ظ„ظ… ظٹظڈط¤ظƒط¯ ط§ظƒطھظ…ط§ظ„ ط§ظ„ط­ط°ظپ" }),
  ).toBeVisible({ timeout: 20000 });
  expect(deletes).toBe(0);
  await reauthDeletionEmulator(page, email);
  await expect(
    page.getByText(
      "ط­ظڈط°ظپ ط§ظ„ط­ط³ط§ط¨ ظˆظ…ط­ط§ظˆظ„ط§طھظ‡ ط§ظ„ط³ط­ط§ط¨ظٹط© ظ†ظ‡ط§ط¦ظٹظ‹ط§. ظ…ط­ط§ظˆظ„ط§طھ ظ‡ط°ط§ ط§ظ„ط¬ظ‡ط§ط² ط¨ط§ظ‚ظٹط©.",
      { exact: true },
    ),
  ).toBeVisible();
  expect(deletes).toBe(1);
});
test("deletion: explicit cancellation then pending Google-provider emulator deletion resumes; device data stays", async ({
  page,
}, info) => {
  await page.goto("/dashboard");
  const uid = await loginDeletionSdk(
    page,
    `delete-${info.project.name}-${Date.now()}@example.test`,
  );
  await seedLocalPreservation(page);
  let deletes = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/api/account/deletion") && r.method() === "DELETE")
      deletes++;
  });
  await prepareDeletion(page);
  await page
    .getByRole("button", { name: "ط¥ظ„ط؛ط§ط، ط­ط°ظپ ط§ظ„ط­ط³ط§ط¨", exact: true })
    .click();
  expect(deletes).toBe(0);
  await page
    .getByRole("button", { name: "ظ…ط±ط§ط¬ط¹ط© ط­ط°ظپ ط§ظ„ط­ط³ط§ط¨", exact: true })
    .click();
  await expect(
    page.getByLabel("ط§ظƒطھط¨: ط­ط°ظپ ط­ط³ط§ط¨ظٹ ظ†ظ‡ط§ط¦ظٹظ‹ط§", { exact: true }),
  ).toHaveValue("");
  await expect(
    page.getByRole("button", {
      name: "طھط£ظƒظٹط¯ ظ‡ظˆظٹطھظٹ ظˆط­ط°ظپ ط­ط³ط§ط¨ظٹ ظ†ظ‡ط§ط¦ظٹظ‹ط§",
      exact: true,
    }),
  ).toBeDisabled();
  await seedPendingDeletion(uid);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "ط§ط³طھظƒظ…ط§ظ„ ط­ط°ظپ ط§ظ„ط­ط³ط§ط¨", exact: true }),
  ).toBeVisible();
  await page
    .getByLabel("ط§ظƒطھط¨: ط­ط°ظپ ط­ط³ط§ط¨ظٹ ظ†ظ‡ط§ط¦ظٹظ‹ط§", { exact: true })
    .fill("ط­ط°ظپ ط­ط³ط§ط¨ظٹ ظ†ظ‡ط§ط¦ظٹظ‹ط§");
  await page
    .getByLabel("ط£ظپظ‡ظ… ط£ظ† ط­ط°ظپ ط§ظ„ط­ط³ط§ط¨ ط§ظ„ط³ط­ط§ط¨ظٹ ظ†ظ‡ط§ط¦ظٹ ظˆط£ظˆط§ظپظ‚ ط¹ظ„ظٹظ‡", { exact: true })
    .check();
  await page
    .getByRole("button", { name: "ط§ط³طھظƒظ…ط§ظ„ ط­ط°ظپ ط§ظ„ط­ط³ط§ط¨", exact: true })
    .click();
  await expect(
    page.getByText(
      "ط­ظڈط°ظپ ط§ظ„ط­ط³ط§ط¨ ظˆظ…ط­ط§ظˆظ„ط§طھظ‡ ط§ظ„ط³ط­ط§ط¨ظٹط© ظ†ظ‡ط§ط¦ظٹظ‹ط§. ظ…ط­ط§ظˆظ„ط§طھ ظ‡ط°ط§ ط§ظ„ط¬ظ‡ط§ط² ط¨ط§ظ‚ظٹط©.",
      { exact: true },
    ),
  ).toBeVisible();
  expect(deletes).toBe(2);
  await verifyLocalPreservation(page);
  await page.reload();
  await verifyLocalPreservation(page);
  await expect(
    page.getByRole("button", { name: "ط§ظ„ظ…طھط§ط¨ط¹ط© ط¨ط§ط³طھط®ط¯ط§ظ… Google", exact: true }),
  ).toBeVisible();
});
test("deletion: external reauth failure sends no DELETE; offline retry and lost completed response never claim success", async ({
  page,
}, info) => {
  await page.goto("/dashboard");
  const uid = await loginDeletionSdk(
    page,
    `offline-${info.project.name}-${Date.now()}@example.test`,
  );
  await seedLocalPreservation(page);
  await prepareDeletion(page);
  let deletes = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/api/account/deletion") && r.method() === "DELETE")
      deletes++;
  });
  // Simulate the observed unavailable loader, not Firebase or the app API.
  await page.route("https://apis.google.com/**", (r) =>
    r.abort("internetdisconnected"),
  );
  await page
    .getByRole("button", { name: "طھط£ظƒظٹط¯ ظ‡ظˆظٹطھظٹ ظˆط­ط°ظپ ط­ط³ط§ط¨ظٹ ظ†ظ‡ط§ط¦ظٹظ‹ط§", exact: true })
    .click();
  await expect(
    page.getByRole("alert").filter({ hasText: "ظ„ظ… ظٹظڈط¤ظƒط¯ ط§ظƒطھظ…ط§ظ„ ط§ظ„ط­ط°ظپ" }),
  ).toBeVisible();
  expect(deletes).toBe(0);
  await seedPendingDeletion(uid);
  await page.reload();
  await page
    .getByLabel("ط§ظƒطھط¨: ط­ط°ظپ ط­ط³ط§ط¨ظٹ ظ†ظ‡ط§ط¦ظٹظ‹ط§", { exact: true })
    .fill("ط­ط°ظپ ط­ط³ط§ط¨ظٹ ظ†ظ‡ط§ط¦ظٹظ‹ط§");
  await page
    .getByLabel("ط£ظپظ‡ظ… ط£ظ† ط­ط°ظپ ط§ظ„ط­ط³ط§ط¨ ط§ظ„ط³ط­ط§ط¨ظٹ ظ†ظ‡ط§ط¦ظٹ ظˆط£ظˆط§ظپظ‚ ط¹ظ„ظٹظ‡", { exact: true })
    .check();
  await page.route("**/api/account/deletion", (r) =>
    r.request().method() === "DELETE"
      ? r.abort("internetdisconnected")
      : r.continue(),
  );
  await page
    .getByRole("button", { name: "ط§ط³طھظƒظ…ط§ظ„ ط­ط°ظپ ط§ظ„ط­ط³ط§ط¨", exact: true })
    .click();
  await expect(
    page.getByRole("alert").filter({ hasText: "ظ„ظ… ظٹظڈط¤ظƒط¯ ط§ظƒطھظ…ط§ظ„ ط§ظ„ط­ط°ظپ" }),
  ).toBeVisible();
  await verifyLocalPreservation(page);
  await page.unroute("**/api/account/deletion");
  // Let the server finish but drop its final acknowledgement. UI must not infer success.
  await page.route("**/api/account/deletion", async (r) => {
    if (r.request().method() !== "DELETE") return r.continue();
    const response = await r.fetch();
    const body = await response.json();
    if (body.status === "deleted") await r.abort("connectionclosed");
    else await r.fulfill({ response });
  });
  await page
    .getByRole("button", { name: "ط§ط³طھظƒظ…ط§ظ„ ط­ط°ظپ ط§ظ„ط­ط³ط§ط¨", exact: true })
    .click();
  await expect(
    page.getByRole("alert").filter({ hasText: "ظ„ظ… ظٹظڈط¤ظƒط¯ ط§ظƒطھظ…ط§ظ„ ط§ظ„ط­ط°ظپ" }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "ط­ظڈط°ظپ ط§ظ„ط­ط³ط§ط¨ ظˆظ…ط­ط§ظˆظ„ط§طھظ‡ ط§ظ„ط³ط­ط§ط¨ظٹط© ظ†ظ‡ط§ط¦ظٹظ‹ط§. ظ…ط­ط§ظˆظ„ط§طھ ظ‡ط°ط§ ط§ظ„ط¬ظ‡ط§ط² ط¨ط§ظ‚ظٹط©.",
      { exact: true },
    ),
  ).toHaveCount(0);
  await verifyLocalPreservation(page);
});
