import { expect, type Page } from "@playwright/test";
import { buildSync } from "esbuild";
// Use the existing SDK/persistence format, not manually injected tokens or an app
// auth backdoor. This fixture is only bundled in the Node test process. Google's
// popup loader still needs apis.google.com even with the Auth Emulator, so this
// isolates storage acceptance from that external dependency. It is NOT OAuth QA.
const fixtureOrigin = new URL(process.env.BASE_URL ?? "http://127.0.0.1:3205");
if (process.env.RUN_FIREBASE_EMULATOR === "true" && (fixtureOrigin.hostname !== "127.0.0.1" || fixtureOrigin.protocol !== "http:")) throw new Error("Local test origin required");
const authFixture = buildSync({
  stdin: { resolveDir: process.cwd(), contents: `
    import {initializeApp} from "firebase/app";
    import {initializeAuth,indexedDBLocalPersistence,connectAuthEmulator,createUserWithEmailAndPassword,signInWithEmailAndPassword} from "firebase/auth";
    export async function signIn(email) {
      if(location.origin!==${JSON.stringify(fixtureOrigin.origin)} || !email.endsWith("@example.test")) throw Error("Emulator fixture only");
      const app=initializeApp({apiKey:"demo-emulator-key",authDomain:${JSON.stringify(fixtureOrigin.host)},projectId:"demo-burhan",appId:"demo-burhan-web"},"burhan-account");
      const auth=initializeAuth(app,{persistence:indexedDBLocalPersistence});
      connectAuthEmulator(auth,"http://127.0.0.1:9099",{disableWarnings:true});
      try { await createUserWithEmailAndPassword(auth,email,"Emulator-only-pass1!"); }
      catch(e) { if(e.code!=="auth/email-already-in-use") throw e; await signInWithEmailAndPassword(auth,email,"Emulator-only-pass1!"); }
      // No token, Cookie, password or auth object is returned to Playwright.
    }
  ` }, bundle: true, write: false, format: "iife", globalName: "EmulatorAuthFixture", platform: "browser", minify: true,
}).outputFiles[0].text;
export async function emulatorLogin(page: Page, email: string) {
  if (process.env.RUN_FIREBASE_EMULATOR !== "true") throw new Error("Emulator only");
  await page.context().route(/^https:\/\/(unpkg\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//, route => route.abort());
  await page.goto("/dashboard");
  await page.addScriptTag({ content: authFixture });
  await page.evaluate(async email => {
    await (window as unknown as {EmulatorAuthFixture:{signIn(email:string):Promise<void>}}).EmulatorAuthFixture.signIn(email);
  }, email);
  await page.reload();
  await expect(page.getByRole("region", { name: "الملف الشخصي" })).toBeVisible();
}
