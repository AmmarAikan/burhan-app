import assert from "node:assert/strict";
import { readFile, readdir, stat, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { resolve, relative } from "node:path";
import { z } from "zod";
import { attestationSchema, policySchema } from "../../../../scripts/lib/release-guard.mjs";

const dir = fileURLToPath(new URL(".", import.meta.url));
const root = resolve(dir, "../../../..");
const json = async name => JSON.parse((await readFile(resolve(dir, name), "utf8")).replace(/^\uFEFF/, ""));
const baseline = await json("FIREWALL_BASELINE_V4.json"), log = await json("LOG_ACTIVE_V5.json"), final = await json("FINAL_ACTIVE.json");
const policy = policySchema.parse(JSON.parse(await readFile(resolve(root, "config/release-policy.json"), "utf8")));
assert.equal(baseline.version, 4); assert.equal(log.version, 5); assert.equal(final.version, 6);
assert.equal(log.rules.find(r => r.id === policy.hostRuleId).action.mitigate.action, "log");
assert.equal(final.rules.find(r => r.id === policy.hostRuleId).action.mitigate.action, "deny");
assert.equal(final.rules.length, 2); assert.equal(final.firewallEnabled, true);
assert.deepEqual(final.rules.filter(r => r.id !== policy.hostRuleId), baseline.rules);
for (const [key, value] of Object.entries(baseline)) if (!["rules", "version", "updatedAt"].includes(key)) assert.deepEqual(final[key], value, key);
const exclusions = [...policy.mutableAliases, policy.immutableException.host];
assert.deepEqual(final.rules.find(r => r.id === policy.hostRuleId).conditionGroup,
  [{conditions:[{op:"ninc",type:"host",value:[...exclusions].sort()}]}]);
const inventory = await json("PREAPPLY_INVENTORY.json");
assert.equal(inventory.deployments.length,54); assert.equal(inventory.aliases.length,14);
const hosts=[...new Set([...inventory.deployments.map(d=>d.url),...inventory.aliases.map(a=>a.host)])];
assert.equal(hosts.length,68);
const expected=hosts.filter(h=>!exclusions.includes(h)).sort(), edge=await json("EDGE_HOST_DENIALS.json");
assert.equal(edge.length,64);assert.deepEqual(edge.map(r=>r.host).sort(),expected);
for(const row of edge){assert.equal(row.status,403);assert.equal(new URL(row.finalUrl).hostname,row.host);assert.ok(row.requestId);}
const correlation=await json("CDN_CORRELATION.json");
assert.equal(correlation.action,"deny");assert.equal(correlation.ruleId,policy.hostRuleId);
assert.ok(edge.some(r=>r.requestId===correlation.xVercelId&&r.requestId.endsWith(correlation.requestId)));
const health=await json("OFFICIAL_POST_DENY.json");
assert.equal(health.http,200);assert.equal(health.approvedIdentity,true);assert.equal(health.cloudAttemptCount,4);assert.equal(health.deletionEnabled,false);
assert.deepEqual(health.reads.map(r=>r.status),[200,200,200]);
for(const r of await json("EXCLUSIONS_PUBLIC_SMOKE.json"))assert.equal(r.status,200);
const report=await json("STORED_REPORT_SMOKE.json");assert.equal(report.status,200);assert.equal(report.reportRendered,true);assert.equal(report.newCloudSaves,0);
const tap=await readFile(resolve(dir,"release-guard-tests.tap"),"utf8");assert.match(tap,/# pass 54/);assert.match(tap,/# fail 0/);
assert.deepEqual(JSON.parse(await readFile(resolve(root,"schemas/release-attestation.schema.json"),"utf8")),z.toJSONSchema(attestationSchema));
execFileSync("git",["diff","--check"],{cwd:root,stdio:"pipe"});
execFileSync("git",["diff","--quiet","6137f9f6f48f9bfa666d06a440988f7e873c71d1","HEAD","--","src"],{cwd:root,stdio:"pipe"});
execFileSync("git",["diff","--quiet","--","src","firestore.rules","firestore.indexes.json","firebase.json","package-lock.json"],{cwd:root,stdio:"pipe"});
const reviewFiles=["AGENTS.md","README.md","BATCH_11_RESUME.md","BATCH_12_RESUME.md","package.json",".github/workflows/ci.yml","config/release-policy.json","schemas/release-attestation.schema.json","scripts/lib/release-guard.mjs","scripts/lib/release-evidence.mjs","scripts/check-release.mjs","scripts/controlled-release.mjs","tests/release-guard.test.mjs","docs/RELEASE_RUNBOOK.md","docs/ROADMAP.md","docs/BACKLOG.md","docs/IMPLEMENTATION_LOG.md","docs/BATCH11_ACCOUNT_DELETION.md"];
const source=[];
for(const file of reviewFiles){const data=await readFile(resolve(root,file));const text=data.toString("utf8");assert.doesNotMatch(text,/AIza[A-Za-z0-9_-]{30,}|gh[pousr]_[A-Za-z0-9]{30,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,file);source.push({path:file,sha256:createHash("sha256").update(data).digest("hex")});}
const validation={clientDate:"2026-12-03",status:"PASS",newGuardTests:54,targetedESLint:"PASS (separate recorded command)",edgeHostsDenied:64,excludedHostsHealthy:4,officialAuthenticatedReads:3,deletionEnabled:false,wafVersion:6,customRules:2,additionalCostUSD:0,applicationAndFirebaseSourceUnchanged:true,guardDeliveryActivated:false,rawWireProof:"DEFERRED",fullApplicationTests:"not repeated; no application source changes",commitPushMergeDeploy:"not performed"};
await writeFile(resolve(dir,"LOCAL_VALIDATION.json"),JSON.stringify(validation,null,2)+"\n");
await writeFile(resolve(dir,"REVIEW_FILES.json"),JSON.stringify({scope:"Explicit reviewed files only; preserve historical checkpoint folders; no git add .",evidenceDirectory:"docs/validation/batch11/finalization-2026-12-03",excludeFromPublication:["*.png"],evidenceScope:"Only sanitized text evidence accompanies the source/governance package; screenshots and historical checkpoints remain local",files:source},null,2)+"\n");
const files=[];
for(const name of (await readdir(dir)).sort()){const p=resolve(dir,name);if(name==="FILES_MANIFEST.json"||!(await stat(p)).isFile())continue;const bytes=await readFile(p);files.push({path:relative(dir,p).replaceAll("\\","/"),bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex"),distribution:name.endsWith(".png")?"local-only":"reviewed-text"});}
await writeFile(resolve(dir,"FILES_MANIFEST.json"),JSON.stringify({clientDate:"2026-12-03",files},null,2)+"\n");
console.log(JSON.stringify(validation,null,2));
