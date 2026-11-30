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
test("rules: existing active accounts retain the same access under legacy and deletion rules", async () => {
  const candidate = await readFile("firestore.rules", "utf8");
  const legacy = await readFile(
    "tests/firebase/fixtures/pre-deletion.rules",
    "utf8",
  );
  try {
    for (const rules of [legacy, candidate]) {
      await env.cleanup();
      env = await initializeTestEnvironment({
        projectId: "demo-burhan",
        firestore: { host: "127.0.0.1", port: 8080, rules },
      });
      const owner = env.authenticatedContext("alice").firestore();
      const other = env.authenticatedContext("bob").firestore();
      const guest = env.unauthenticatedContext().firestore();
      await assertSucceeds(getDoc(doc(owner, "users/alice")));
      await assertSucceeds(
        getDoc(doc(owner, "users/alice/attempts/attempt-a")),
      );
      await assertSucceeds(getDocs(collection(owner, "users/alice/attempts")));
      await assertFails(getDoc(doc(other, "users/alice")));
      await assertFails(getDoc(doc(guest, "users/alice")));
      await assertFails(
        updateDoc(doc(owner, "users/alice"), { role: "admin" }),
      );
      await assertFails(
        deleteDoc(doc(other, "users/alice/attempts/attempt-a")),
      );
    }
  } finally {
    await env.cleanup();
    env = await initializeTestEnvironment({
      projectId: "demo-burhan",
      firestore: { host: "127.0.0.1", port: 8080, rules: candidate },
    });
  }
});
test("rules: owner can read their profile, attempt and private list", async () => {
  const db = env.authenticatedContext("alice").firestore();
  await assertSucceeds(getDoc(doc(db, "users/alice")));
  await assertSucceeds(getDoc(doc(db, "users/alice/attempts/attempt-a")));
  await assertSucceeds(getDocs(collection(db, "users/alice/attempts")));
});
test("rules: unauthenticated requests cannot read any private data", async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(db, "users/alice")));
  await assertFails(getDoc(doc(db, "users/alice/attempts/attempt-a")));
  await assertFails(getDocs(collection(db, "users/alice/attempts")));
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
test("rules: deletion fence hides owner data and cannot be read, removed or forged by any client", async () => {
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), "accountDeletions/alice"), {
      phase: "attempts",
    });
  });
  for (const uid of ["alice", "bob"]) {
    const db = env.authenticatedContext(uid).firestore();
    await assertFails(getDoc(doc(db, "users/alice")));
    await assertFails(getDocs(collection(db, "users/alice/attempts")));
    await assertFails(getDoc(doc(db, "accountDeletions/alice")));
    await assertFails(deleteDoc(doc(db, "accountDeletions/alice")));
    await assertFails(
      setDoc(doc(db, "accountDeletions/bob"), { phase: "auth" }),
    );
  }
});
