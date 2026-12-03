import test from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdtemp, rmdir, writeFile, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { evaluateRelease, fenceDigest } from "../scripts/lib/release-guard.mjs";
import {
  runControlledRelease,
  withReleaseLock,
} from "../scripts/controlled-release.mjs";
import { main } from "../scripts/check-release.mjs";
import { verifyReleaseAttestation } from "../scripts/lib/release-evidence.mjs";

const policy = JSON.parse(
  await readFile(
    new URL("../config/release-policy.json", import.meta.url),
    "utf8",
  ),
);
const now = Date.parse("2026-12-03T00:00:00.000Z");
function fixture() {
  const old = {
    id: policy.immutableException.deploymentId,
    url: policy.immutableException.host,
    sha: policy.immutableException.sha,
    sourceDigest: "a".repeat(64),
    projectId: policy.projectId,
    teamId: policy.teamId,
    repository: policy.repository,
    state: "READY",
  };
  const candidate = {
    ...old,
    id: "dpl_FutureApproved",
    url: "burhan-future-approved.vercel.app",
    sha: "b".repeat(40),
    sourceDigest: "b".repeat(64),
  };
  const attestations = [old, candidate].map((a) => ({
    schemaVersion: 1,
    deploymentId: a.id,
    sha: a.sha,
    sourceDigest: a.sourceDigest,
    projectId: a.projectId,
    repository: a.repository,
    fenceVersion: 1,
    approvedAt: new Date(now).toISOString(),
    approvalRef: "test-only-owner-review",
    ciRunIds: [42],
    workflow: policy.trustedWorkflow,
    conclusion: "success",
  }));
  return {
    attestations,
    snapshot: {
      observedAt: new Date(now).toISOString(),
      candidate,
      deployments: [old, candidate],
      aliases: policy.mutableAliases.map((host) => ({
        host,
        deploymentId: old.id,
        redirect: null,
      })),
      waf: {
        firewallEnabled: true,
        rules: [
          {
            id: policy.accountRuleId,
            active: true,
            valid: true,
            action: { mitigate: { action: "deny" } },
          },
          {
            id: policy.hostRuleId,
            active: true,
            valid: true,
            action: { mitigate: { action: "deny" } },
            conditionGroup: [
              {
                conditions: [
                  {
                    type: "host",
                    op: "ninc",
                    value: [...policy.mutableAliases, old.url],
                  },
                ],
              },
            ],
          },
        ],
      },
      runtime: { deletionEnabled: false, pendingDeletion: false },
      delivery: { autoPromotionDisabled: true, exclusiveController: true },
    },
  };
}
const evaluate = (f, options = {}) =>
  evaluateRelease(policy, f.snapshot, f.attestations, {
    operation: "promote",
    now,
    ...options,
  });
test("future approved SHA passes without moving immutable exception", () =>
  assert.equal(evaluate(fixture()).allowed, true));
test("compatible rollback uses same gate", () => {
  const f = fixture();
  f.snapshot.candidate = f.snapshot.deployments[0];
  assert.equal(evaluate(f, { operation: "rollback" }).allowed, true);
});
for (const [name, mutate] of [
  [
    "unfenced historical artifact",
    (f) => {
      f.attestations[1].fenceVersion = 0;
    },
  ],
  [
    "missing independent approval",
    (f) => {
      f.attestations = [];
    },
  ],
  [
    "candidate supplied safe=true",
    (f) => {
      f.attestations[1].safe = true;
    },
  ],
  [
    "wrong source digest",
    (f) => {
      f.attestations[1].sourceDigest = "c".repeat(64);
    },
  ],
  [
    "wrong SHA",
    (f) => {
      f.attestations[1].sha = "c".repeat(40);
    },
  ],
  [
    "wrong project",
    (f) => {
      f.snapshot.candidate.projectId = "prj_wrong";
    },
  ],
  [
    "wrong team",
    (f) => {
      f.snapshot.candidate.teamId = "team_wrong";
    },
  ],
  [
    "wrong repository",
    (f) => {
      f.attestations[1].repository = "other/repo";
    },
  ],
  [
    "wrong workflow",
    (f) => {
      f.attestations[1].workflow = "untrusted.yml";
    },
  ],
  [
    "failed CI",
    (f) => {
      f.attestations[1].conclusion = "failure";
    },
  ],
  [
    "pending CI",
    (f) => {
      f.attestations[1].conclusion = "in_progress";
    },
  ],
  [
    "stale proof",
    (f) => {
      f.attestations[1].approvedAt = "2025-01-01T00:00:00.000Z";
    },
  ],
  [
    "stale snapshot",
    (f) => {
      f.snapshot.observedAt = "2025-01-01T00:00:00.000Z";
    },
  ],
  [
    "future clock",
    (f) => {
      f.snapshot.observedAt = "2027-01-01T00:00:00.000Z";
    },
  ],
  [
    "unknown READY status",
    (f) => {
      f.snapshot.candidate.state = "BUILDING";
    },
  ],
  [
    "missing flag evidence",
    (f) => {
      delete f.snapshot.runtime.deletionEnabled;
    },
  ],
  [
    "deletion enabled",
    (f) => {
      f.snapshot.runtime.deletionEnabled = true;
    },
  ],
  [
    "pending deletion freeze",
    (f) => {
      f.snapshot.runtime.pendingDeletion = true;
    },
  ],
  [
    "auto promotion still enabled",
    (f) => {
      f.snapshot.delivery.autoPromotionDisabled = false;
    },
  ],
  [
    "independent alias controller",
    (f) => {
      f.snapshot.delivery.exclusiveController = false;
    },
  ],
  [
    "unknown alias",
    (f) => {
      f.snapshot.aliases[0].host = "burhan-wrong.vercel.app";
    },
  ],
  [
    "duplicate alias",
    (f) => {
      f.snapshot.aliases[0] = f.snapshot.aliases[1];
    },
  ],
  [
    "alias to unsafe missing deployment",
    (f) => {
      f.snapshot.aliases[0].deploymentId = "dpl_Unknown";
    },
  ],
  [
    "immutable hostname treated as mutable alias",
    (f) => {
      f.snapshot.aliases[0].host = policy.immutableException.host;
    },
  ],
  [
    "immutable artifact drift",
    (f) => {
      f.snapshot.deployments[0].url = "burhan-unsafe.vercel.app";
    },
  ],
  [
    "firewall disabled",
    (f) => {
      f.snapshot.waf.firewallEnabled = false;
    },
  ],
  [
    "unexpected active rule",
    (f) => {
      f.snapshot.waf.rules.push({ id: "bypass" });
    },
  ],
  [
    "host rule Log",
    (f) => {
      f.snapshot.waf.rules[1].action.mitigate.action = "log";
    },
  ],
  [
    "host rule invalid",
    (f) => {
      f.snapshot.waf.rules[1].valid = false;
    },
  ],
  [
    "host exception expansion",
    (f) => {
      f.snapshot.waf.rules[1].conditionGroup[0].conditions[0].value.push(
        "burhan-unsafe.vercel.app",
      );
    },
  ],
  [
    "path condition reintroduced",
    (f) => {
      f.snapshot.waf.rules[1].conditionGroup[0].conditions.push({
        type: "path",
        op: "pre",
        value: "/api/account",
      });
    },
  ],
  [
    "duplicate proof",
    (f) => {
      f.attestations.push(f.attestations[0]);
    },
  ],
])
  test(`fail closed: ${name}`, () => {
    const f = fixture();
    mutate(f);
    assert.equal(evaluate(f).allowed, false);
  });

test("post-check requires three mutable aliases to converge", () => {
  const f = fixture();
  assert.equal(evaluate(f, { phase: "after" }).allowed, false);
  f.snapshot.aliases.forEach((a) => {
    a.deploymentId = f.snapshot.candidate.id;
  });
  assert.equal(evaluate(f, { phase: "after" }).allowed, true);
});
test("source digest binds file names and exact bytes; missing source fails", () => {
  const a = fenceDigest(["a", "b"], (p) => Buffer.from(p));
  assert.notEqual(
    a,
    fenceDigest(["a", "b"], (p) => Buffer.from(p + "changed")),
  );
  assert.equal(
    a,
    fenceDigest(["b", "a"], (p) => Buffer.from(p)),
  );
  assert.throws(() => fenceDigest(["missing"], () => undefined));
});
async function harness(task) {
  const parent = await mkdtemp(join(tmpdir(), "burhan-guard-test-"));
  const f = fixture(),
    calls = [];
  const io = {
    readSnapshot: async () => structuredClone(f.snapshot),
    verifyAttestations: async () => structuredClone(f.attestations),
    promote: async (id) => {
      calls.push(["promote", id]);
    },
    assignAlias: async (host, id) => {
      calls.push(["alias", host, id]);
      f.snapshot.aliases.find((a) => a.host === host).deploymentId = id;
    },
  };
  try {
    await task({
      f,
      io,
      calls,
      opts: {
        now,
        lockParent: parent,
        authorizedController: true,
        execute: true,
      },
    });
  } finally {
    await rmdir(parent);
  }
}
test("controller defaults to dry-run and produces zero mutation calls", () =>
  harness(async ({ io, calls, opts }) => {
    const r = await runControlledRelease(policy, io, {
      ...opts,
      execute: false,
    });
    assert.equal(r.status, "DRY_RUN");
    assert.deepEqual(calls, []);
  }));
test("mocked valid release writes only the three mutable aliases", () =>
  harness(async ({ io, calls, opts }) => {
    assert.equal(
      (await runControlledRelease(policy, io, opts)).status,
      "VERIFIED",
    );
    assert.deepEqual(
      calls.filter((c) => c[0] === "alias").map((c) => c[1]),
      policy.mutableAliases,
    );
    assert.equal(
      calls.some((c) => c[1] === policy.immutableException.host),
      false,
    );
  }));
test("controller rejects an unapproved writer before any mutation", () =>
  harness(async ({ io, calls, opts }) => {
    await assert.rejects(
      runControlledRelease(policy, io, {
        ...opts,
        authorizedController: false,
      }),
    );
    assert.deepEqual(calls, []);
  }));
test("API timeout and missing proof fail without mutations", () =>
  harness(async ({ io, calls, opts }) => {
    io.readSnapshot = async () => {
      throw new Error("timeout");
    };
    await assert.rejects(runControlledRelease(policy, io, opts));
    assert.deepEqual(calls, []);
  }));
test("unsafe rollback is refused before mutation", () =>
  harness(async ({ f, io, calls, opts }) => {
    f.attestations = [];
    await assert.rejects(
      runControlledRelease(policy, io, { ...opts, operation: "rollback" }),
    );
    assert.deepEqual(calls, []);
  }));
test("fresh pre-check catches a concurrent alias change", () =>
  harness(async ({ f, io, calls, opts }) => {
    let n = 0;
    io.readSnapshot = async () => {
      if (++n === 2)
        f.snapshot.aliases[0].deploymentId = f.snapshot.candidate.id;
      return structuredClone(f.snapshot);
    };
    await assert.rejects(
      runControlledRelease(policy, io, opts),
      /CONCURRENT_CHANGE/,
    );
    assert.deepEqual(calls, []);
  }));
test("partial alias failure stops; no automatic unsafe rollback", () =>
  harness(async ({ io, calls, opts }) => {
    io.assignAlias = async () => {
      throw new Error("partial alias failure");
    };
    await assert.rejects(
      runControlledRelease(policy, io, opts),
      /partial alias failure/,
    );
    assert.equal(calls.length, 1);
    assert.equal(calls[0][0], "promote");
  }));
test("post-promotion metadata drift stops alias writes", () =>
  harness(async ({ f, io, calls, opts }) => {
    io.promote = async (id) => {
      calls.push(["promote", id]);
      f.snapshot.runtime.deletionEnabled = true;
    };
    await assert.rejects(
      runControlledRelease(policy, io, opts),
      /DRIFT_DURING_PROMOTION/,
    );
    assert.equal(calls.length, 1);
  }));
test("exclusive local lock refuses a second controller and releases after failure", async () => {
  const parent = await mkdtemp(join(tmpdir(), "burhan-lock-test-"));
  try {
    await withReleaseLock(
      "prj_test",
      async () => {
        await assert.rejects(
          withReleaseLock(
            "prj_test",
            async () => assert.fail("must not run"),
            parent,
          ),
          { code: "EEXIST" },
        );
      },
      parent,
    );
    await assert.rejects(
      withReleaseLock(
        "prj_test",
        async () => {
          throw new Error("failed");
        },
        parent,
      ),
    );
    assert.equal(
      await withReleaseLock("prj_test", async () => "released", parent),
      "released",
    );
  } finally {
    await rmdir(parent);
  }
});
test("diagnostic CLI cannot accept execute or missing snapshot", async () => {
  await assert.rejects(main(["--execute"]));
  await assert.rejects(main(["--snapshot", "/no-such-burhan-snapshot.json"]));
});
test("valid diagnostic packet still cannot authorize execution", async () => {
  const parent = await mkdtemp(join(tmpdir(), "burhan-packet-test-"));
  const path = join(parent, "packet.json");
  try {
    const f = fixture();
    const at = new Date().toISOString();
    f.snapshot.observedAt = at;
    f.attestations.forEach((a) => {
      a.approvedAt = at;
    });
    await writeFile(path, JSON.stringify({ ...f, operation: "promote" }));
    const result = await main(["--snapshot", path]);
    assert.equal(result.allowed, true);
    assert.equal(result.executionAuthorized, false);
    assert.equal(result.provenance, "UNVERIFIED_INPUT");
  } finally {
    await unlink(path);
    await rmdir(parent);
  }
});
function verifierFixture() {
  const f = fixture(),
    artifact = f.snapshot.candidate,
    proof = f.attestations[1];
  proof.sourceDigest = fenceDigest(policy.fencePaths, (p) => Buffer.from(p));
  artifact.sourceDigest = proof.sourceDigest;
  const approval = { ...proof, approved: true };
  const run = {
    id: 42,
    repository: policy.repository,
    sha: proof.sha,
    workflow: policy.trustedWorkflow,
    conclusion: "success",
    requiredJobs: { check: "success", firebase: "success" },
  };
  const services = {
    readOwnerApproval: async () => approval,
    readDeployment: async () => artifact,
    readDeploymentSource: async (_id, path) => Buffer.from(path),
    readCIRun: async () => run,
  };
  return { proof, services, approval, run, artifact };
}
test("independent read-only verifier binds deployed bytes, owner review and exact CI", async () => {
  const f = verifierFixture();
  assert.deepEqual(
    await verifyReleaseAttestation(policy, f.proof, f.services),
    f.proof,
  );
});
for (const [name, mutate] of [
  [
    "no independent approval",
    (f) => {
      f.approval.approved = false;
    },
  ],
  [
    "approval for another SHA",
    (f) => {
      f.approval.sha = "c".repeat(40);
    },
  ],
  [
    "wrong CI head",
    (f) => {
      f.run.sha = "c".repeat(40);
    },
  ],
  [
    "missing Firebase CI job",
    (f) => {
      delete f.run.requiredJobs.firebase;
    },
  ],
  [
    "changed deployed bytes",
    (f) => {
      f.services.readDeploymentSource = async () => Buffer.from("changed");
    },
  ],
  [
    "owner API unavailable",
    (f) => {
      f.services.readOwnerApproval = async () => {
        throw new Error("timeout");
      };
    },
  ],
])
  test(`independent verifier rejects ${name}`, async () => {
    const f = verifierFixture();
    mutate(f);
    await assert.rejects(verifyReleaseAttestation(policy, f.proof, f.services));
  });
