import { describe, it, expect } from "vitest";
import {
  deletionEnabled,
  deletionAllowedForUid,
  recentGoogleAuthentication,
} from "./deletion-policy";
describe("deletion authorization policy", () => {
  const local = {
    FIREBASE_TEST_MODE: "1",
    FIREBASE_PROJECT_ID: "demo-burhan",
    FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
    FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080",
  };
  it("is disabled by default in live environments and cannot use partial emulator configuration", () => {
    expect(
      deletionEnabled({
        FIREBASE_PROJECT_ID: "burhan-skills",
        VERCEL: "1",
        VERCEL_ENV: "production",
      }),
    ).toBe(false);
    expect(deletionEnabled(local)).toBe(true);
    for (const key of Object.keys(local))
      expect(deletionEnabled({ ...local, [key]: undefined })).toBe(false);
    expect(deletionEnabled({ ...local, VERCEL: "1" })).toBe(false);
    expect(
      deletionEnabled({ ...local, ACCOUNT_DELETION_ENABLED: "false" }),
    ).toBe(false);
  });
  it("requires explicit project-scoped live enablement and a verified-UID Preview pilot allowlist", () => {
    const env = {
      FIREBASE_PROJECT_ID: "burhan-skills",
      VERCEL: "1",
      VERCEL_ENV: "preview",
      ACCOUNT_DELETION_ENABLED: "true",
    };
    expect(deletionEnabled(env)).toBe(true);
    expect(deletionAllowedForUid(env, "alice")).toBe(false);
    expect(
      deletionAllowedForUid(
        { ...env, ACCOUNT_DELETION_ALLOWED_UID: "alice" },
        "alice",
      ),
    ).toBe(true);
    expect(
      deletionAllowedForUid(
        { ...env, ACCOUNT_DELETION_ALLOWED_UID: "alice" },
        "bob",
      ),
    ).toBe(false);
    expect(
      deletionEnabled({ ...env, FIREBASE_PROJECT_ID: "other-project" }),
    ).toBe(false);
    expect(
      deletionEnabled({
        ...env,
        FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
      }),
    ).toBe(false);
  });
  it("accepts only recently authenticated Google claims, not token refresh time", () => {
    const t = { auth_time: 1000, firebase: { sign_in_provider: "google.com" } };
    expect(recentGoogleAuthentication(t, 1300)).toBe(true);
    for (const auth_time of [999, 1301, 0, NaN, 1000.1, "1000", undefined])
      expect(recentGoogleAuthentication({ ...t, auth_time }, 1300)).toBe(false);
    for (const sign_in_provider of [
      "password",
      "custom",
      "anonymous",
      undefined,
    ])
      expect(
        recentGoogleAuthentication(
          { ...t, firebase: { sign_in_provider } },
          1300,
        ),
      ).toBe(false);
    expect(recentGoogleAuthentication({ firebase: t.firebase }, 1300)).toBe(
      false,
    );
  });
});
