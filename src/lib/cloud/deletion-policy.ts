export const DELETION_CONFIRMATION = "حذف حسابي نهائيًا";

// Destructive live operations are OFF unless separately enabled by an operator.
// Request bodies and public browser settings cannot enable this server gate.
export function deletionEnabled(
  env: Readonly<Record<string, string | undefined>>,
) {
  if (env.ACCOUNT_DELETION_ENABLED === "false") return false;
  const local =
    env.FIREBASE_TEST_MODE === "1" &&
    !env.VERCEL &&
    env.FIREBASE_PROJECT_ID?.startsWith("demo-") &&
    env.FIREBASE_AUTH_EMULATOR_HOST === "127.0.0.1:9099" &&
    env.FIRESTORE_EMULATOR_HOST === "127.0.0.1:8080";
  return (
    !!local ||
    (env.ACCOUNT_DELETION_ENABLED === "true" &&
      env.FIREBASE_PROJECT_ID === "burhan-skills" &&
      !env.FIREBASE_AUTH_EMULATOR_HOST &&
      !env.FIRESTORE_EMULATOR_HOST &&
      env.FIREBASE_TEST_MODE !== "1")
  );
}

export function recentGoogleAuthentication(
  token: { auth_time?: unknown; firebase?: { sign_in_provider?: unknown } },
  now: number,
) {
  return (
    token.firebase?.sign_in_provider === "google.com" &&
    typeof token.auth_time === "number" &&
    Number.isInteger(token.auth_time) &&
    token.auth_time <= now &&
    now - token.auth_time <= 300 &&
    token.auth_time > 0
  );
}

export function deletionAllowedForUid(
  env: Readonly<Record<string, string | undefined>>,
  uid: string,
) {
  if (!deletionEnabled(env)) return false;
  const pilot = env.ACCOUNT_DELETION_ALLOWED_UID;
  if (env.VERCEL_ENV === "preview" && !pilot) return false;
  return !pilot || (/^[a-zA-Z0-9_-]{1,128}$/.test(pilot) && pilot === uid);
}
