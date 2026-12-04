import "server-only";
import { Sandbox } from "@vercel/sandbox";
import type { Firestore } from "firebase-admin/firestore";
import { AccountError } from "../../firebase/admin";
import { SESSION_MS } from "./model";
import { WORKER } from "./worker";
import webSource from "./web-checks.generated.json";

// Only a clean tooling image is retained. No source/audio ever enters this image.
export const TOOL_SNAPSHOT = "snap_uHcDuDm8ZU3jCGI71EGKdLhptNob";
export class ProviderLimitError extends AccountError {
  constructor() {
    super(503, "verification-quota-paused");
  }
}
async function toolingSnapshot(db: Firestore) {
  const ref = db.doc("verificationControl/tooling"),
    now = Date.now();
  const existing = await db.runTransaction(async (t) => {
    const doc = await t.get(ref),
      data = doc.data();
    if (data?.snapshotId && /^snap_[a-zA-Z0-9]+$/.test(data.snapshotId))
      return data.snapshotId as string;
    if (Number(data?.until ?? 0) > now)
      throw new AccountError(503, "verification-busy");
    // At most two bootstrap attempts, including failures; no automatic downloads.
    if (Number(data?.attempts ?? 0) >= 2)
      throw new AccountError(503, "verification-paused");
    t.set(ref, {
      until: now + SESSION_MS,
      attempts: Number(data?.attempts ?? 0) + 1,
    });
    return null;
  });
  if (existing) return existing;
  const tools = await Sandbox.create({
    name: "burhan-tools-" + crypto.randomUUID(),
    source: { type: "snapshot", snapshotId: TOOL_SNAPSHOT },
    persistent: false,
    networkPolicy: "deny-all",
    timeout: 60000,
    resources: { vcpus: 1 },
    ports: [],
    env: {},
  });
  try {
    // This clone has NEVER received candidate code/audio. Keep only this immutable
    // tools-only snapshot, without the default seven-day expiration.
    const snapshot = await tools.snapshot({ expiration: 0 });
    if (snapshot.expiresAt || !/^snap_[a-zA-Z0-9]+$/.test(snapshot.snapshotId))
      throw new AccountError(503, "verification-paused");
    await ref.set(
      { snapshotId: snapshot.snapshotId, until: 0 },
      { merge: true },
    );
    return snapshot.snapshotId;
  } finally {
    await tools.stop().catch(() => {});
  }
}
export async function createVerifier(name: string, db: Firestore) {
  try {
    const snapshotId = await toolingSnapshot(db);
    const sandbox = await Sandbox.create({
      name,
      source: { type: "snapshot", snapshotId },
      persistent: false,
      networkPolicy: "deny-all",
      timeout: SESSION_MS,
      resources: { vcpus: 1 },
      ports: [],
      env: {},
    });
    try {
      if (sandbox.persistent || sandbox.status !== "running")
        throw Error("invalid-sandbox");
      await sandbox.updateNetworkPolicy("deny-all");
      await sandbox.mkDir("/vercel/verification");
      await sandbox.writeFiles([
        { path: "/vercel/verification/worker.cjs", content: WORKER },
        { path: "/vercel/verification/web.js", content: webSource },
      ]);
      return sandbox;
    } catch {
      await sandbox.stop().catch(() => {});
      throw new AccountError(503, "verification-paused");
    }
  } catch (error) {
    const e = error as {
      status?: number;
      statusCode?: number;
      response?: { status: number };
    };
    if (e.status === 429 || e.statusCode === 429 || e.response?.status === 429)
      throw new ProviderLimitError();
    throw error;
  }
}
export async function getVerifier(name: string) {
  const s = await Sandbox.get({ name, resume: false });
  if (s.status !== "running" || s.persistent)
    throw new AccountError(409, "verification-expired");
  return s;
}
export async function runVerifier(
  s: Sandbox,
  input: object,
  signal: AbortSignal,
) {
  signal.throwIfAborted();
  await s.writeFiles(
    [
      {
        path: "/vercel/verification/input.json",
        content: JSON.stringify(input),
      },
    ],
    { signal },
  );
  const result = await s.runCommand({
    cmd: "node",
    args: ["/vercel/verification/worker.cjs"],
    env: { PLAYWRIGHT_BROWSERS_PATH: "/vercel/burhan-tools/browsers" },
    timeoutMs: 45000,
    signal,
  });
  signal.throwIfAborted();
  const output = await s.readFileToBuffer(
    { path: "/vercel/verification/result.json" },
    { signal },
  );
  if (
    result.exitCode !== 0 ||
    !output ||
    output.length > 100 ||
    JSON.parse(output.toString()).passed !== true
  )
    throw new AccountError(409, "verification-failed");
}
export async function stopVerifier(name: string) {
  // Hard VM deadline is the final cleanup guarantee if the process is killed.
  try {
    const s = await Sandbox.get({ name, resume: false });
    if (["stopped", "failed", "aborted"].includes(s.status)) return true;
    if (s.persistent) return false;
    await s.stop();
    return true;
  } catch {
    return false;
  }
}
