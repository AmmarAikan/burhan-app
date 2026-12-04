import assert from "node:assert/strict";
import { expect, type Page } from "@playwright/test";
import { buildSync } from "esbuild";
const fixtureOrigin = new URL(process.env.BASE_URL ?? "http://127.0.0.1:5511");
if (
  fixtureOrigin.protocol !== "http:" ||
  fixtureOrigin.hostname !== "127.0.0.1"
)
  throw Error("Local emulator origin required");

export const sdkFixture = buildSync({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import {initializeApp} from "firebase/app";
import {initializeAuth,indexedDBLocalPersistence,connectAuthEmulator,signInWithCredential,GoogleAuthProvider} from "firebase/auth";
export async function signIn(email){
 if(location.origin!==${JSON.stringify(fixtureOrigin.origin)} || !email.endsWith("@example.test"))throw Error("local fixture only");
 const app=initializeApp({apiKey:"demo-emulator-key",authDomain:location.host,projectId:"demo-burhan",appId:"demo-burhan-web"},"burhan-account");
 const auth=initializeAuth(app,{persistence:indexedDBLocalPersistence});connectAuthEmulator(auth,"http://127.0.0.1:9099",{disableWarnings:true});
 const result=await signInWithCredential(auth,GoogleAuthProvider.credential(JSON.stringify({sub:email,email,email_verified:true,name:"Synthetic Local Candidate"})));
 return result.user.uid;
}`,
  },
  bundle: true,
  write: false,
  format: "iife",
  globalName: "DeletionEmulatorFixture",
  platform: "browser",
  minify: true,
}).outputFiles[0].text;

// Official emulator SDK credentials, not a Google OAuth result. Only the
// synthetic UID is returned; no session material leaves the browser.
export async function loginDeletionSdk(page: Page, email: string) {
  assert.equal(new URL(page.url()).origin, fixtureOrigin.origin);
  await page.addScriptTag({ content: sdkFixture });
  const uid = await page.evaluate(
    (email) =>
      (
        window as unknown as {
          DeletionEmulatorFixture: { signIn(email: string): Promise<string> };
        }
      ).DeletionEmulatorFixture.signIn(email),
    email,
  );
  await page.reload();
  await page.getByRole("region", { name: "الملف الشخصي" }).waitFor();
  return uid;
}
export async function seedPendingDeletion(uid: string) {
  assert.match(uid, /^[a-zA-Z0-9_-]{1,128}$/);
  const prefix = "projects/demo-burhan/databases/(default)/documents/",
    at = new Date().toISOString();
  const r = await fetch(
    "http://127.0.0.1:8080/v1/projects/demo-burhan/databases/(default)/documents:commit",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer owner",
      },
      body: JSON.stringify({
        writes: [
          {
            update: {
              name: prefix + "accountDeletions/" + uid,
              fields: {
                phase: { stringValue: "attempts" },
                startedAt: { stringValue: at },
              },
            },
          },
          ...Array.from({ length: 21 }, (_, i) => ({
            update: {
              name: prefix + "users/" + uid + "/attempts/local-" + i,
              fields: {
                ownerUid: { stringValue: uid },
                payloadJson: { stringValue: "synthetic" },
              },
            },
          })),
        ],
      }),
    },
  );
  assert.equal(r.status, 200);
}

export async function loginDeletionEmulator(page: Page, email: string) {
  assert.equal(new URL(page.url()).hostname, "127.0.0.1");
  await page
    .context()
    .route(
      /^https:\/\/(unpkg\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//,
      (r) => r.abort(),
    );
  const popupPromise = page.waitForEvent("popup");
  await page
    .getByRole("button", { name: "المتابعة باستخدام Google", exact: true })
    .click();
  const popup = await popupPromise;
  await popup.getByRole("button", { name: /Add new account/i }).click();
  await popup.locator("#email-input").fill(email);
  await popup.locator("#display-name-input").fill("Synthetic Local Candidate");
  await popup.getByRole("button", { name: /Sign in/i }).click();
  await page.getByRole("region", { name: "الملف الشخصي" }).waitFor();
  await page
    .getByRole("button", { name: "مراجعة حذف الحساب", exact: true })
    .waitFor();
}
export async function prepareDeletion(page: Page) {
  console.log("deletion fixture: opening review");
  await page
    .getByRole("button", { name: "مراجعة حذف الحساب", exact: true })
    .click();
  console.log("deletion fixture: review opened");
  await page
    .getByLabel("اكتب: حذف حسابي نهائيًا", { exact: true })
    .fill("حذف حسابي نهائيًا");
  console.log("deletion fixture: confirmation filled");
  const consent = page
    .getByLabel("أفهم أن حذف الحساب السحابي نهائي وأوافق عليه", { exact: true });
  // Native input sizing differs across platforms. No horizontal expansion may
  // shift mobile pointer coordinates outside the visual viewport.
  await expect.poll(() => page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )).toBeLessThanOrEqual(1);
  await consent.check();
  await expect(consent).toBeChecked();
  console.log("deletion fixture: consent checked");
}
export async function reauthDeletionEmulator(page: Page, email: string) {
  const popupPromise = page.waitForEvent("popup");
  await page
    .getByRole("button", { name: "تأكيد هويتي وحذف حسابي نهائيًا", exact: true })
    .click();
  const popup = await popupPromise;
  // Select the same official Auth Emulator identity; no session material read.
  await popup.getByText(email, { exact: true }).click();
}
export async function seedLocalPreservation(page: Page) {
  return page.evaluate(async () => {
    localStorage.setItem("burhan:batch11:preserve", "synthetic local evidence");
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const r = indexedDB.open("burhan-private-speaking-v1", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("recordings");
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(Error("idb failed"));
    });
    await new Promise<void>((resolve, reject) => {
      const tx = database.transaction("recordings", "readwrite");
      tx.objectStore("recordings").put(
        { blob: new Blob(["synthetic local audio"], { type: "audio/wav" }) },
        "batch11-local-only",
      );
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(Error("idb failed"));
    });
    database.close();
    return localStorage.getItem("burhan:batch11:preserve");
  });
}
export async function verifyLocalPreservation(page: Page) {
  const result = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const r = indexedDB.open("burhan-private-speaking-v1", 1);
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(Error("idb failed"));
    });
    const blob = await new Promise<Blob>((resolve, reject) => {
      const r = db
        .transaction("recordings")
        .objectStore("recordings")
        .get("batch11-local-only");
      r.onsuccess = () => resolve(r.result.blob);
      r.onerror = () => reject(Error("idb failed"));
    });
    db.close();
    return {
      local: localStorage.getItem("burhan:batch11:preserve"),
      audio: await blob.text(),
    };
  });
  assert.deepEqual(result, {
    local: "synthetic local evidence",
    audio: "synthetic local audio",
  });
}
