import {
  attestationSchema,
  fenceDigest,
  policySchema,
} from "./release-guard.mjs";

// Read-only adapter contract. Services are supplied by the approved operator;
// never load an adapter from candidate JSON or trust its own "verified" field.
// No credentials, environment values or source bytes are returned in the proof.
export async function verifyReleaseAttestation(policyInput, input, services) {
  const policy = policySchema.parse(policyInput),
    proof = attestationSchema.parse(input);
  const approval = await services.readOwnerApproval(proof.approvalRef);
  if (
    approval?.approved !== true ||
    approval.repository !== policy.repository ||
    approval.deploymentId !== proof.deploymentId ||
    approval.sha !== proof.sha ||
    approval.sourceDigest !== proof.sourceDigest ||
    approval.fenceVersion !== proof.fenceVersion ||
    approval.approvedAt !== proof.approvedAt
  )
    throw new Error("Independent owner approval missing or mismatched");
  const artifact = await services.readDeployment(proof.deploymentId);
  if (
    artifact?.id !== proof.deploymentId ||
    artifact.sha !== proof.sha ||
    artifact.state !== "READY" ||
    artifact.projectId !== policy.projectId ||
    artifact.teamId !== policy.teamId ||
    artifact.repository !== policy.repository ||
    proof.repository !== policy.repository ||
    proof.projectId !== policy.projectId ||
    proof.workflow !== policy.trustedWorkflow ||
    proof.fenceVersion < policy.minimumFenceVersion
  )
    throw new Error("Deployment identity mismatch");
  const bytes = new Map();
  for (const path of policy.fencePaths)
    bytes.set(
      path,
      await services.readDeploymentSource(proof.deploymentId, path),
    );
  if (
    fenceDigest(policy.fencePaths, (path) => bytes.get(path)) !==
    proof.sourceDigest
  )
    throw new Error("Deployed fence source mismatch");
  for (const id of proof.ciRunIds) {
    const run = await services.readCIRun(id);
    if (
      run?.id !== id ||
      run.repository !== policy.repository ||
      run.sha !== proof.sha ||
      run.workflow !== policy.trustedWorkflow ||
      run.conclusion !== "success" ||
      run.requiredJobs?.check !== "success" ||
      run.requiredJobs?.firebase !== "success"
    )
      throw new Error("Trusted CI proof missing or mismatched");
  }
  return proof;
}
