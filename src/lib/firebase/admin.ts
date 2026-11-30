import "server-only";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth, type DecodedIdToken } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
export class AccountError extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(code);
  }
}
export function adminServices() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const emulator =
    process.env.FIREBASE_TEST_MODE === "1" &&
    !process.env.VERCEL &&
    projectId?.startsWith("demo-") &&
    process.env.FIREBASE_AUTH_EMULATOR_HOST === "127.0.0.1:9099" &&
    process.env.FIRESTORE_EMULATOR_HOST === "127.0.0.1:8080";
  if (
    (process.env.FIREBASE_AUTH_EMULATOR_HOST ||
      process.env.FIRESTORE_EMULATOR_HOST) &&
    !emulator
  )
    throw new AccountError(503, "configuration");
  if (
    !projectId ||
    (!emulator &&
      (!process.env.FIREBASE_CLIENT_EMAIL || !process.env.FIREBASE_PRIVATE_KEY))
  )
    throw new AccountError(503, "configuration");
  const app =
    getApps().find((a) => a.name === "burhan-server") ??
    initializeApp(
      emulator
        ? { projectId }
        : {
            projectId,
            credential: cert({
              projectId,
              clientEmail: process.env.FIREBASE_CLIENT_EMAIL!,
              privateKey: process.env.FIREBASE_PRIVATE_KEY!.replace(
                /\\n/g,
                "\n",
              ),
            }),
          },
      "burhan-server",
    );
  return { auth: getAuth(app), db: getFirestore(app) };
}
export async function accountOwner(
  request: Request,
  allowDeletedIdentity = false,
) {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ") || header.length > 8192)
    throw new AccountError(401, "unauthenticated");
  const { auth, db } = adminServices();
  try {
    const token = await auth.verifyIdToken(header.slice(7), true);
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(token.uid)) throw new Error();
    return { uid: token.uid, token, db, deletedIdentity: false };
  } catch (error) {
    // Only the deletion endpoint may finish journal cleanup / acknowledge a
    // lost response after Auth deletion. Still verify signature and expiry;
    // revoked or disabled existing users are never accepted by this fallback.
    if (
      allowDeletedIdentity &&
      (error as { code?: string })?.code === "auth/user-not-found"
    ) {
      try {
        let token: DecodedIdToken;
        try {
          token = await auth.verifyIdToken(header.slice(7));
        } catch (verificationError) {
          // Admin SDK 14 also forces the live-user lookup in Emulator mode,
          // even when checkRevoked=false. Both calls already verified the JWT
          // before reporting user-not-found. Only for the locally guarded
          // emulator, recover those already-verified claims from the payload.
          if (
            process.env.FIREBASE_TEST_MODE !== "1" ||
            process.env.VERCEL ||
            !process.env.FIREBASE_PROJECT_ID?.startsWith("demo-") ||
            process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099" ||
            (verificationError as { code?: string })?.code !==
              "auth/user-not-found"
          )
            throw verificationError;
          token = JSON.parse(
            Buffer.from(header.slice(7).split(".")[1], "base64url").toString(),
          ) as DecodedIdToken;
          token.uid = token.sub;
        }
        if (!/^[a-zA-Z0-9_-]{1,128}$/.test(token.uid)) throw new Error();
        return { uid: token.uid, token, db, deletedIdentity: true };
      } catch {}
    }
    throw new AccountError(401, "unauthenticated");
  }
}
export async function readAccountBody(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    throw new AccountError(400, "invalid");
  const reader = request.body?.getReader();
  if (!reader) throw new AccountError(400, "invalid");
  let size = 0;
  const parts: Uint8Array[] = [];
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    size += part.value.length;
    if (size > 230_000) {
      await reader.cancel();
      throw new AccountError(413, "too-large");
    }
    parts.push(part.value);
  }
  try {
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const part of parts) {
      bytes.set(part, offset);
      offset += part.length;
    }
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new AccountError(400, "invalid");
  }
}
export function accountFailure(error: unknown) {
  if (error instanceof AccountError)
    return Response.json(
      { error: error.code },
      { status: error.status, headers: { "Cache-Control": "no-store" } },
    );
  return Response.json(
    { error: "invalid-or-unavailable" },
    { status: 400, headers: { "Cache-Control": "no-store" } },
  );
}
export function privateJson(data: unknown) {
  return Response.json(data, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
