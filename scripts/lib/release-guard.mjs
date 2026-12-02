import { createHash } from "node:crypto";
import { z } from "zod";

const sha = z.string().regex(/^[a-f0-9]{40}$/);
const digest = z.string().regex(/^[a-f0-9]{64}$/);
const host = z.string().regex(/^[a-z0-9.-]+\.vercel\.app$/);
const deploymentId = z.string().regex(/^dpl_[a-zA-Z0-9]+$/);
const timestamp = z.string().datetime();
export const policySchema = z
  .object({
    schemaVersion: z.literal(1),
    projectId: z.string().startsWith("prj_"),
    teamId: z.string().startsWith("team_"),
    repository: z.string().min(3),
    officialHost: host,
    mutableAliases: z.array(host).length(3),
    immutableException: z.object({ host, deploymentId, sha }).strict(),
    hostRuleId: z.string().min(1),
    accountRuleId: z.string().min(1),
    minimumFenceVersion: z.number().int().positive(),
    trustedWorkflow: z.string().min(1),
    maxSnapshotAgeSeconds: z.number().int().positive(),
    maxAttestationAgeDays: z.number().int().positive(),
    fencePaths: z.array(z.string().min(1)).nonempty(),
  })
  .strict();
export const attestationSchema = z
  .object({
    schemaVersion: z.literal(1),
    deploymentId,
    sha,
    sourceDigest: digest,
    projectId: z.string(),
    repository: z.string(),
    fenceVersion: z.number().int().positive(),
    approvedAt: timestamp,
    approvalRef: z.string().min(1),
    ciRunIds: z.array(z.number().int().positive()).nonempty(),
    workflow: z.string(),
    conclusion: z.literal("success"),
  })
  .strict();
const artifactSchema = z
  .object({
    id: deploymentId,
    url: host,
    sha,
    sourceDigest: digest,
    projectId: z.string(),
    teamId: z.string(),
    repository: z.string(),
    state: z.literal("READY"),
  })
  .strict();
const snapshotSchema = z
  .object({
    observedAt: timestamp,
    candidate: artifactSchema,
    deployments: z.array(artifactSchema).nonempty(),
    aliases: z
      .array(z.object({ host, deploymentId, redirect: z.null() }).strict())
      .length(3),
    waf: z
      .object({
        firewallEnabled: z.boolean(),
        rules: z.array(z.record(z.string(), z.unknown())),
      })
      .strict(),
    runtime: z
      .object({ deletionEnabled: z.boolean(), pendingDeletion: z.boolean() })
      .strict(),
    delivery: z
      .object({
        autoPromotionDisabled: z.boolean(),
        exclusiveController: z.boolean(),
      })
      .strict(),
  })
  .strict();
const sameSet = (a, b) =>
  a.length === b.length &&
  new Set(a).size === a.length &&
  [...a].sort().every((v, i) => v === [...b].sort()[i]);

// Digest exact committed file bytes, supplied by a trusted owning-source reader.
export function fenceDigest(paths, readBytes) {
  const hash = createHash("sha256");
  for (const path of [...paths].sort()) {
    const bytes = readBytes(path);
    if (!(bytes instanceof Uint8Array))
      throw new Error("Fence source unavailable");
    hash
      .update(path)
      .update("\0")
      .update(String(bytes.length))
      .update("\0")
      .update(bytes);
  }
  return hash.digest("hex");
}

// Attestations must come from an independent approved evidence verifier, not the
// candidate or snapshot JSON. The offline CLI is diagnostic and cannot write.
export function evaluateRelease(
  policyInput,
  snapshotInput,
  attestationsInput,
  options = {},
) {
  const violations = [];
  const deny = (code) => violations.push(code);
  const p = policySchema.safeParse(policyInput),
    s = snapshotSchema.safeParse(snapshotInput);
  const aa = z.array(attestationSchema).safeParse(attestationsInput);
  if (!p.success || !s.success || !aa.success)
    return { allowed: false, violations: ["INVALID_OR_MISSING_EVIDENCE"] };
  const policy = p.data,
    snapshot = s.data,
    attestations = aa.data;
  const now = options.now ?? Date.now(),
    phase = options.phase ?? "before";
  if (!["promote", "rollback", "alias-repair"].includes(options.operation))
    deny("UNKNOWN_OPERATION");
  if (!["before", "after"].includes(phase) || !Number.isFinite(now))
    deny("INVALID_CLOCK_OR_PHASE");
  const age = now - Date.parse(snapshot.observedAt);
  if (age < 0 || age > policy.maxSnapshotAgeSeconds * 1000)
    deny("STALE_SNAPSHOT");
  const exceptions = [...policy.mutableAliases, policy.immutableException.host];
  if (
    !sameSet(
      policy.mutableAliases,
      snapshot.aliases.map((a) => a.host),
    ) ||
    !policy.mutableAliases.includes(policy.officialHost) ||
    new Set(exceptions).size !== 4
  )
    deny("EXCEPTION_SET_DRIFT");
  if (snapshot.runtime.deletionEnabled || snapshot.runtime.pendingDeletion)
    deny("DELETION_FREEZE");
  if (
    !snapshot.delivery.autoPromotionDisabled ||
    !snapshot.delivery.exclusiveController
  )
    deny("UNGUARDED_ALIAS_WRITER");
  if (!snapshot.waf.firewallEnabled) deny("FIREWALL_DISABLED");
  const rules = snapshot.waf.rules;
  if (
    !sameSet(
      rules.map((r) => r.id),
      [policy.hostRuleId, policy.accountRuleId],
    )
  )
    deny("WAF_RULE_SET_DRIFT");
  for (const rule of rules) {
    if (
      rule.active !== true ||
      rule.valid !== true ||
      rule.action?.mitigate?.action !== "deny" ||
      Object.keys(rule.action?.mitigate ?? {}).some((k) => k !== "action")
    )
      deny("WAF_ACTION_DRIFT");
  }
  const rule = rules.find((r) => r.id === policy.hostRuleId);
  const groups = rule?.conditionGroup,
    conditions = groups?.[0]?.conditions;
  if (
    !Array.isArray(groups) ||
    groups.length !== 1 ||
    !Array.isArray(conditions) ||
    conditions.length !== 1 ||
    conditions[0].type !== "host" ||
    conditions[0].op !== "ninc" ||
    !Array.isArray(conditions[0].value) ||
    !sameSet(conditions[0].value, exceptions)
  )
    deny("HOST_CONTAINMENT_DRIFT");
  if (
    new Set(snapshot.deployments.map((d) => d.id)).size !==
      snapshot.deployments.length ||
    new Set(attestations.map((a) => a.deploymentId)).size !==
      attestations.length
  )
    deny("DUPLICATE_ARTIFACT_EVIDENCE");
  const validate = (artifact) => {
    if (!artifact) {
      deny("MISSING_ARTIFACT");
      return;
    }
    if (
      artifact.projectId !== policy.projectId ||
      artifact.teamId !== policy.teamId ||
      artifact.repository !== policy.repository
    )
      deny("ARTIFACT_OWNERSHIP");
    const proof = attestations.find((a) => a.deploymentId === artifact.id);
    if (
      !proof ||
      proof.sha !== artifact.sha ||
      proof.sourceDigest !== artifact.sourceDigest ||
      proof.projectId !== policy.projectId ||
      proof.repository !== policy.repository ||
      proof.workflow !== policy.trustedWorkflow ||
      proof.fenceVersion < policy.minimumFenceVersion
    ) {
      deny("UNAPPROVED_OR_UNFENCED_ARTIFACT");
      return;
    }
    const evidenceAge = now - Date.parse(proof.approvedAt);
    if (
      evidenceAge < 0 ||
      evidenceAge > policy.maxAttestationAgeDays * 86400000
    )
      deny("STALE_APPROVAL");
  };
  validate(snapshot.candidate);
  const indexedCandidate = snapshot.deployments.find(
    (d) => d.id === snapshot.candidate.id,
  );
  if (JSON.stringify(indexedCandidate) !== JSON.stringify(snapshot.candidate))
    deny("CANDIDATE_METADATA_DRIFT");
  for (const alias of snapshot.aliases) {
    validate(snapshot.deployments.find((d) => d.id === alias.deploymentId));
    if (phase === "after" && alias.deploymentId !== snapshot.candidate.id)
      deny("ALIAS_NOT_CONVERGED");
  }
  const immutable = snapshot.deployments.find(
    (d) => d.id === policy.immutableException.deploymentId,
  );
  validate(immutable);
  if (
    immutable?.url !== policy.immutableException.host ||
    immutable?.sha !== policy.immutableException.sha
  )
    deny("IMMUTABLE_EXCEPTION_DRIFT");
  return {
    allowed: violations.length === 0,
    violations: [...new Set(violations)],
  };
}
