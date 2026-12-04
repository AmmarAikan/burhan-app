import { it, expect, vi } from "vitest";
import type { Firestore } from "firebase-admin/firestore";
const mocks = vi.hoisted(() => ({ create: vi.fn(), get: vi.fn() }));
vi.mock("@vercel/sandbox", () => ({ Sandbox: mocks }));
import { createVerifier, stopVerifier } from "./sandbox";
it("initializes only a clean, credential-free non-expiring tools snapshot before creating an ephemeral deny-all verifier", async () => {
  let saved: Record<string, unknown> = {};
  const set = vi.fn(async (value: Record<string, unknown>) => {
    saved = { ...saved, ...value };
  });
  const db = {
    doc: () => ({ set }),
    runTransaction: async (fn: (t: unknown) => unknown) =>
      fn({ get: async () => ({ data: () => saved }), set }),
  } as unknown as Firestore;
  const snapshot = vi.fn(async () => ({
      snapshotId: "snap_PermanentCleanTools",
    })),
    toolsStop = vi.fn(async () => {});
  const writeFiles = vi.fn(async () => {}),
    verifier = {
      persistent: false,
      status: "running",
      updateNetworkPolicy: vi.fn(async () => {}),
      mkDir: vi.fn(async () => {}),
      writeFiles,
      stop: vi.fn(),
    };
  mocks.create
    .mockReset()
    .mockResolvedValueOnce({ snapshot, stop: toolsStop })
    .mockResolvedValueOnce(verifier);
  await createVerifier("test-user-vm", db);
  expect(snapshot).toHaveBeenCalledWith({ expiration: 0 });
  expect(toolsStop).toHaveBeenCalled();
  expect(saved.snapshotId).toBe("snap_PermanentCleanTools");
  expect(mocks.create.mock.calls[0][0]).toMatchObject({
    persistent: false,
    networkPolicy: "deny-all",
    env: {},
    ports: [],
    timeout: 60000,
  });
  expect(mocks.create.mock.calls[1][0]).toMatchObject({
    name: "test-user-vm",
    persistent: false,
    networkPolicy: "deny-all",
    env: {},
    ports: [],
    timeout: 180000,
    source: { type: "snapshot", snapshotId: "snap_PermanentCleanTools" },
  });
  for (const [options] of mocks.create.mock.calls) {
    expect(
      Object.keys(options).some((k) => /token|secret|credential/i.test(k)),
    ).toBe(false);
  }
  expect(writeFiles).toHaveBeenCalledTimes(1);
  expect(writeFiles.mock.invocationCallOrder[0]).toBeGreaterThan(
    snapshot.mock.invocationCallOrder[0],
  );
});
it("an uncertain stop is not reported as cleaned up", async () => {
  mocks.get.mockRejectedValueOnce(Error("provider unavailable"));
  expect(await stopVerifier("unknown")).toBe(false);
  mocks.get.mockResolvedValueOnce({ status: "stopped" });
  expect(await stopVerifier("stopped")).toBe(true);
});
it("maps provider quota rejection to a pause without upgrading or retrying", async () => {
  const db = {
    doc: () => ({}),
    runTransaction: async (fn: (t: unknown) => unknown) =>
      fn({
        get: async () => ({ data: () => ({ snapshotId: "snap_CleanTools" }) }),
      }),
  } as unknown as Firestore;
  mocks.create.mockReset().mockRejectedValueOnce({ response: { status: 429 } });
  await expect(createVerifier("quota-rejected", db)).rejects.toMatchObject({
    code: "verification-quota-paused",
    status: 503,
  });
  expect(mocks.create).toHaveBeenCalledTimes(1);
});
