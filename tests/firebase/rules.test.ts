import { before, after, beforeEach, test } from "node:test";
import { readFile } from "node:fs/promises";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  doc,
  setDoc,
  getDoc,
  deleteDoc,
  getDocs,
  collection,
  updateDoc,
} from "firebase/firestore";
let env: RulesTestEnvironment;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-burhan",
    firestore: {
      host: "127.0.0.1",
      port: 8080,
      rules: await readFile("firestore.rules", "utf8"),
    },
  });
});
after(async () => {
  await env.cleanup();
});
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), "users/alice"), {
      uid: "alice",
      preference: "company-representative",
    });
    await setDoc(doc(c.firestore(), "users/alice/attempts/attempt-a"), {
      ownerUid: "alice",
      schemaVersion: 1,
      payloadJson: "{}",
    });
  });
});
test("rules: owner can read their profile, attempt and private list", async () => {
  const db = env.authenticatedContext("alice").firestore();
  await assertSucceeds(getDoc(doc(db, "users/alice")));
  await assertSucceeds(getDoc(doc(db, "users/alice/attempts/attempt-a")));
  await assertSucceeds(getDocs(collection(db, "users/alice/attempts")));
});
test("rules: certificates are API-only, including for their owner", async () => {
  await env.withSecurityRulesDisabled(async (c) =>
    setDoc(doc(c.firestore(), "users/alice/certificates/data-analysis-v1"), {
      ownerUid: "alice",
      id: "private-certificate",
    }),
  );
  for (const db of [
    env.authenticatedContext("alice").firestore(),
    env.authenticatedContext("bob").firestore(),
    env.unauthenticatedContext().firestore(),
  ]) {
    const ref = doc(db, "users/alice/certificates/data-analysis-v1");
    await assertFails(getDoc(ref));
    await assertFails(getDocs(collection(db, "users/alice/certificates")));
    await assertFails(setDoc(ref, { ownerUid: "alice", eligible: true }));
    await assertFails(deleteDoc(ref));
  }
});
test("rules: unauthenticated requests cannot read any private data", async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(db, "users/alice")));
  await assertFails(getDoc(doc(db, "users/alice/attempts/attempt-a")));
  await assertFails(getDocs(collection(db, "users/alice/attempts")));
});
test("rules: verification receipts, upload control and platform budgets are API-only", async () => {
  for (const identity of ["alice", "bob", null]) {
    const db = identity
      ? env.authenticatedContext(identity).firestore()
      : env.unauthenticatedContext().firestore();
    for (const path of [
      "users/alice/verificationReceipts/attempt-a",
      "users/alice/verificationSessions/session-a",
      "users/alice/verificationControl/quota",
      "verificationControl/sandbox",
      "verificationControl/tooling",
    ]) {
      const ref = doc(db, path);
      await assertFails(getDoc(ref));
      await assertFails(setDoc(ref, { passed: true }));
      await assertFails(deleteDoc(ref));
    }
  }
});
test("rules: another user cannot read, update, delete or create in owner namespace", async () => {
  const db = env.authenticatedContext("bob").firestore(),
    ref = doc(db, "users/alice/attempts/attempt-a");
  await assertFails(getDoc(ref));
  await assertFails(getDocs(collection(db, "users/alice/attempts")));
  await assertFails(updateDoc(ref, { ownerUid: "bob" }));
  await assertFails(deleteDoc(ref));
  await assertFails(
    setDoc(doc(db, "users/alice/attempts/new"), { ownerUid: "bob" }),
  );
});
test("rules: even owners cannot bypass server schema, size or protected fields through direct writes", async () => {
  const db = env.authenticatedContext("alice").firestore(),
    ref = doc(db, "users/alice/attempts/attempt-a");
  await assertFails(
    setDoc(doc(db, "users/alice/attempts/new"), {
      schemaVersion: 999,
      payloadJson: "x".repeat(200000),
    }),
  );
  await assertFails(
    updateDoc(ref, {
      ownerUid: "bob",
      revision: 900,
      createdAt: "fake",
      certified: true,
    }),
  );
  await assertFails(deleteDoc(ref));
  await assertFails(
    updateDoc(doc(db, "users/alice"), {
      role: "admin",
      preference: "company-representative",
    }),
  );
});
test("rules: no public users, attempts, reports, companies or role escalation", async () => {
  const db = env
    .authenticatedContext("alice", { admin: true, role: "company" })
    .firestore();
  await assertFails(getDocs(collection(db, "users")));
  await assertFails(getDoc(doc(db, "users/bob")));
  await assertFails(setDoc(doc(db, "reports/public"), { public: true }));
  await assertFails(getDoc(doc(db, "companies/company-a")));
  await assertFails(
    setDoc(doc(db, "users/alice/reports/public"), { public: true }),
  );
});
test("rules: deletion fences block owner reads and cannot be read, created or removed by clients", async () => {
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), "accountDeletions/alice"), {
      phase: "attempts",
      startedAt: new Date().toISOString(),
    });
  });
  const db = env.authenticatedContext("alice").firestore();
  await assertFails(getDoc(doc(db, "users/alice")));
  await assertFails(getDoc(doc(db, "users/alice/attempts/attempt-a")));
  await assertFails(getDocs(collection(db, "users/alice/attempts")));
  await assertFails(getDoc(doc(db, "accountDeletions/alice")));
  await assertFails(deleteDoc(doc(db, "accountDeletions/alice")));
  await assertFails(setDoc(doc(db, "accountDeletions/bob"), { phase: "auth" }));
  await assertFails(getDocs(collection(db, "accountDeletions")));
});
