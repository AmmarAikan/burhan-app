"use client";
import { initializeApp, getApps } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
  browserLocalPersistence,
  setPersistence,
} from "firebase/auth";
let initialization: Promise<ReturnType<typeof getAuth> | null> | null = null;
export function publicConfig() {
  const config = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };
  return Object.values(config).every(Boolean) ? config : null;
}
export function isLocalEmulator() {
  return (
    process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === "true" &&
    typeof window !== "undefined" &&
    ["localhost", "127.0.0.1"].includes(window.location.hostname) &&
    publicConfig()?.projectId?.startsWith("demo-")
  );
}
export function clientAuth() {
  initialization ??= initializeClientAuth();
  return initialization;
}
async function initializeClientAuth() {
  const config = publicConfig();
  if (!config) return null;
  if (
    process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === "true" &&
    !isLocalEmulator()
  )
    throw new Error("إعداد المحاكي محلي فقط.");
  const app =
    getApps().find((a) => a.name === "burhan-account") ??
    initializeApp(config, "burhan-account");
  const auth = getAuth(app);
  if (isLocalEmulator())
    connectAuthEmulator(auth, "http://127.0.0.1:9099", {
      disableWarnings: true,
    });
  await setPersistence(auth, browserLocalPersistence);
  return auth;
}
export function redirectAvailable() {
  return (
    !!publicConfig() &&
    process.env.NEXT_PUBLIC_FIREBASE_PROXY_AUTH === "true" &&
    publicConfig()!.authDomain === window.location.host
  );
}
