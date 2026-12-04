import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { Sandbox } from "@vercel/sandbox";
import { adminServices } from "../../src/lib/firebase/admin";
import {
  POST,
  PUT,
} from "../../src/app/api/account/certificates/verification/route";
import {
  POST as issue,
  GET as certificates,
} from "../../src/app/api/account/certificates/route";
import { GET as profile } from "../../src/app/api/account/profile/route";
import { POST as save } from "../../src/app/api/account/attempts/route";
import { completedWeb } from "../seven-track-fixtures";
import { completedFour } from "../english-four-fixture";
import {
  CHUNK_BYTES,
  QUOTA,
} from "../../src/lib/certificates/verification/model";

const vms = new Map<string, { files: Map<string, Buffer>; stopped: boolean }>();
let failRun = false,
  failCreate = false;
let runGate: { entered: () => void; wait: Promise<void> } | null = null;
let abortDuringRun: AbortController | null = null;
async function login(label: string) {
  const { auth } = adminServices(),
    email = `b131-${label}@example.test`;
  let u;
  try {
    u = await auth.getUserByEmail(email);
  } catch {
    u = await auth.createUser({
      email,
      password: "Emulator-only-pass1!",
      displayName: "أحمد محمد سالم",
    });
  }
  const response = await fetch(
    "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-emulator-key",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        password: "Emulator-only-pass1!",
        returnSecureToken: true,
      }),
    },
  );
  const { idToken } = await response.json();
  assert.ok(idToken);
  return { uid: u.uid, token: idToken as string };
}
function req(token: string, body?: unknown, query = "", binary?: Uint8Array) {
  return new Request(
    "http://localhost/api/account/certificates/verification" + query,
    {
      method: binary ? "PUT" : body ? "POST" : "GET",
      headers: {
        "Content-Type": binary
          ? "application/octet-stream"
          : "application/json",
        Authorization: "Bearer " + token,
      },
      ...(binary
        ? { body: Buffer.from(binary) }
        : body
          ? { body: JSON.stringify(body) }
          : {}),
    },
  );
}
function vm(name: string) {
  const state = vms.get(name)!;
  return {
    name,
    persistent: false,
    status: state.stopped ? "stopped" : "running",
    async updateNetworkPolicy(policy: string) {
      assert.equal(policy, "deny-all");
    },
    async mkDir() {},
    async writeFiles(files: { path: string; content: Uint8Array | string }[]) {
      for (const f of files) state.files.set(f.path, Buffer.from(f.content));
    },
    async runCommand(options: { cmd: string; args: string[] }) {
      assert.equal(options.cmd, "node");
      assert.deepEqual(options.args, ["/vercel/verification/worker.cjs"]);
      const p = JSON.parse(
        state.files.get("/vercel/verification/input.json")!.toString(),
      );
      if (runGate) {
        runGate.entered();
        await runGate.wait;
      }
      abortDuringRun?.abort();
      let passed = !failRun;
      if (p.kind === "english-four-skills") {
        const data = Buffer.concat(
          Array.from({ length: p.chunks }, (_, i) =>
            state.files.get(`/vercel/verification/part-${i}`)!,
          ),
        );
        passed &&=
          data.length === p.bytes &&
          createHash("sha256").update(data).digest("hex") === p.sha256;
      }
      state.files.set(
        "/vercel/verification/result.json",
        Buffer.from(JSON.stringify({ passed })),
      );
      return { exitCode: passed ? 0 : 1 };
    },
    async readFileToBuffer({ path }: { path: string }) {
      return state.files.get(path);
    },
    async stop() {
      state.files.clear();
      state.stopped = true;
    },
  };
}
test("seven-track proof API: real Firestore/Auth issuance, bounded uploads, replay protection, isolation, failures and quotas (VM execution mocked)", async () => {
  assert.ok(process.env.FIREBASE_TEST_MODE === "1" && !process.env.VERCEL);
  mock.method(
    Sandbox,
    "create",
    async (options: Parameters<typeof Sandbox.create>[0]) => {
      if (failCreate) throw Error("provider unavailable");
      assert.equal(options?.persistent, false);
      assert.equal(options?.networkPolicy, "deny-all");
      assert.deepEqual(options?.env, {});
      assert.deepEqual(options?.ports, []);
      assert.equal(options?.timeout, 180000);
      assert.deepEqual(options?.resources, { vcpus: 1 });
      vms.set(options!.name!, { files: new Map(), stopped: false });
      return vm(options!.name!) as unknown as Awaited<
        ReturnType<typeof Sandbox.create>
      >;
    },
  );
  mock.method(
    Sandbox,
    "get",
    async (options: Parameters<typeof Sandbox.get>[0]) =>
      vm(options.name) as unknown as Awaited<ReturnType<typeof Sandbox.get>>,
  );
  const { db } = adminServices(),
    a = await login("owner"),
    b = await login("other");
  await db
    .doc("verificationControl/tooling")
    .set({ snapshotId: "snap_CleanTestTools" });
  const reset = async (uid = a.uid) => {
    await db.doc("verificationControl/sandbox").set({});
    await db.doc(`users/${uid}/verificationControl/quota`).set({});
  };
  await reset();
  await profile(req(a.token));
  await profile(req(b.token));
  const web = completedWeb(),
    audio = completedFour(randomUUID());
  // >3MiB proves ordered multi-request upload without changing the original10MiB cap.
  const bytes = Buffer.alloc(CHUNK_BYTES + 19, 7);
  audio.speaking = {
    ...audio.speaking!,
    bytes: bytes.length,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  };
  for (const [kind, payload] of [
    ["web", web],
    ["english-four-skills", audio],
  ] as const) {
    assert.equal(
      (
        await save(
          req(a.token, { kind, id: payload.id, payload, expectedRevision: 0 }),
        )
      ).status,
      200,
    );
  }
  assert.equal(
    (await POST(req(a.token, { action: "start", attemptId: audio.id }))).status,
    400,
  );
  assert.equal(vms.size, 0, "no audio transfer/environment before consent");
  assert.equal(
    (
      await issue(
        req(a.token, { trackId: "web-development", attemptId: web.id }),
      )
    ).status,
    409,
  );
  assert.equal(
    (await POST(req(b.token, { action: "start", attemptId: web.id }))).status,
    400,
  );
  const first = await POST(
    req(a.token, { action: "start", attemptId: web.id }),
  );
  assert.equal(first.status, 200, await first.clone().text());
  assert.equal((await first.json()).verified, true);
  assert.ok([...vms.values()].every((s) => s.stopped && s.files.size === 0));
  const count = vms.size;
  assert.equal(
    (await POST(req(a.token, { action: "start", attemptId: web.id }))).status,
    200,
  );
  assert.equal(vms.size, count, "valid proof reused without a new Sandbox");
  const issuedWeb = await issue(
    req(a.token, { trackId: "web-development", attemptId: web.id }),
  );
  assert.equal(issuedWeb.status, 200);
  const cert = (await issuedWeb.json()).certificate;
  assert.equal(
    (await certificates(req(b.token, undefined, "?id=" + cert.id))).status,
    404,
  );
  const started = await POST(
    req(a.token, { action: "start", attemptId: audio.id, consent: true }),
  );
  assert.equal(started.status, 200, await started.clone().text());
  const { sessionId } = await started.json();
  assert.equal(
    (
      await PUT(
        req(
          b.token,
          undefined,
          `?sessionId=${sessionId}&index=0`,
          bytes.subarray(0, CHUNK_BYTES),
        ),
      )
    ).status,
    404,
  );
  assert.equal(
    (
      await PUT(
        req(
          a.token,
          undefined,
          `?sessionId=${sessionId}&index=1`,
          bytes.subarray(CHUNK_BYTES),
        ),
      )
    ).status,
    409,
  );
  assert.equal(
    (await POST(req(a.token, { action: "finish", sessionId }))).status,
    409,
  );
  assert.equal(
    (
      await PUT(
        req(
          a.token,
          undefined,
          `?sessionId=${sessionId}&index=0`,
          bytes.subarray(0, CHUNK_BYTES),
        ),
      )
    ).status,
    200,
  );
  assert.equal(
    (
      await PUT(
        req(
          a.token,
          undefined,
          `?sessionId=${sessionId}&index=0`,
          bytes.subarray(0, CHUNK_BYTES),
        ),
      )
    ).status,
    409,
  );
  assert.equal(
    (
      await PUT(
        req(
          a.token,
          undefined,
          `?sessionId=${sessionId}&index=1`,
          bytes.subarray(CHUNK_BYTES),
        ),
      )
    ).status,
    200,
  );
  let enter!: () => void, unblock!: () => void;
  const entered = new Promise<void>((resolve) => {
      enter = resolve;
    }),
    wait = new Promise<void>((resolve) => {
      unblock = resolve;
    });
  runGate = { entered: enter, wait };
  const finalizing = POST(req(a.token, { action: "finish", sessionId }));
  await entered;
  assert.equal(
    (await POST(req(a.token, { action: "finish", sessionId }))).status,
    409,
  );
  assert.equal(
    [...vms.values()].filter((s) => !s.stopped).length,
    1,
    "duplicate finalize must not stop the winning verifier",
  );
  unblock();
  assert.equal((await finalizing).status, 200);
  runGate = null;
  assert.equal(
    (await POST(req(a.token, { action: "finish", sessionId }))).status,
    409,
  );
  assert.ok([...vms.values()].every((s) => s.stopped && s.files.size === 0));
  const issued = await Promise.all(
    Array.from({ length: 6 }, () =>
      issue(
        req(a.token, { trackId: "professional-english", attemptId: audio.id }),
      ),
    ),
  );
  for (const response of issued) assert.equal(response.status, 200);
  assert.equal(
    new Set(
      await Promise.all(
        issued.map(async (r) => (await r.json()).certificate.id),
      ),
    ).size,
    1,
  );
  // Changing a stored revision invalidates the receipt; old issued certificate stays immutable.
  await db.doc(`users/${a.uid}/attempts/${web.id}`).update({ revision: 2 });
  assert.deepEqual(
    (
      await (
        await issue(
          req(a.token, { trackId: "web-development", attemptId: web.id }),
        )
      ).json()
    ).certificate,
    cert,
  );
  await reset();
  failRun = true;
  assert.equal(
    (await POST(req(a.token, { action: "start", attemptId: web.id }))).status,
    409,
  );
  failRun = false;
  assert.ok([...vms.values()].every((s) => s.stopped));
  await reset();
  const controller = new AbortController();
  abortDuringRun = controller;
  assert.equal(
    (
      await POST(
        new Request(req(a.token, { action: "start", attemptId: web.id }), {
          signal: controller.signal,
        }),
      )
    ).status,
    503,
  );
  abortDuringRun = null;
  assert.ok(
    [...vms.values()].every((s) => s.stopped && s.files.size === 0),
    "aborted verification must stop and clean without a new proof",
  );
  await reset();
  failCreate = true;
  assert.equal(
    (await POST(req(a.token, { action: "start", attemptId: web.id }))).status,
    503,
  );
  failCreate = false;
  const proofs = await db
    .doc(`users/${a.uid}/verificationReceipts/${web.id}`)
    .get();
  assert.equal(proofs.data()?.revision, 1);
  await reset();
  const q = db.doc("verificationControl/sandbox"),
    day = new Date().toISOString().slice(0, 10),
    start = Date.now();
  await q.set({ start, day, month: QUOTA.platformMonth, today: 0, leases: [] });
  assert.equal(
    (await POST(req(a.token, { action: "start", attemptId: web.id }))).status,
    429,
  );
  assert.equal(
    (await certificates(req(a.token))).status,
    200,
    "quota exhaustion never disables history",
  );
  assert.equal(
    (
      await issue(
        req(a.token, { trackId: "web-development", attemptId: web.id }),
      )
    ).status,
    200,
  );
  await reset();
  await db
    .doc(`users/${a.uid}/verificationControl/quota`)
    .set({ start, day, month: 0, today: QUOTA.accountDay });
  assert.equal(
    (await POST(req(a.token, { action: "start", attemptId: web.id }))).status,
    429,
  );
  // Wrong-size body tears down the VM and cannot mint a proof.
  await reset();
  await db.doc(`users/${a.uid}/verificationReceipts/${audio.id}`).delete();
  const upload = await (
    await POST(
      req(a.token, { action: "start", attemptId: audio.id, consent: true }),
    )
  ).json();
  assert.equal(
    (
      await PUT(
        req(
          a.token,
          undefined,
          `?sessionId=${upload.sessionId}&index=0`,
          Buffer.alloc(CHUNK_BYTES + 1),
        ),
      )
    ).status,
    413,
  );
  assert.equal(
    (
      await POST(
        req(a.token, { action: "finish", sessionId: upload.sessionId }),
      )
    ).status,
    409,
  );
  assert.ok([...vms.values()].every((s) => s.stopped));
  // Expired sessions cannot receive chunks or produce a proof.
  await reset();
  const expired = await (
    await POST(
      req(a.token, { action: "start", attemptId: audio.id, consent: true }),
    )
  ).json();
  await db
    .doc(`users/${a.uid}/verificationSessions/${expired.sessionId}`)
    .update({ expires: Date.now() - 1 });
  assert.equal(
    (
      await PUT(
        req(
          a.token,
          undefined,
          `?sessionId=${expired.sessionId}&index=0`,
          bytes.subarray(0, CHUNK_BYTES),
        ),
      )
    ).status,
    409,
  );
  await POST(req(a.token, { action: "cancel", sessionId: expired.sessionId }));
  assert.ok([...vms.values()].every((s) => s.stopped));
  mock.restoreAll();
});
