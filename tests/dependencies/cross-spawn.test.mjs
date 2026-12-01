import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import spawn from "cross-spawn";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const root = path.resolve(tmpdir());
const directory = mkdtempSync(path.join(root, "burhan cross-spawn-"));
const helper = path.join(directory, "echo-arguments.cjs");
const batch = path.join(directory, "outside-node-modules.cmd");
writeFileSync(helper, `
if (process.argv[2] === "args") console.log(JSON.stringify(process.argv.slice(3)));
else {
  let input = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", chunk => {
    input += chunk;
    let end;
    while ((end = input.indexOf("\\n")) >= 0) {
      const message = JSON.parse(input.slice(0, end)); input = input.slice(end + 1);
      process.stdout.write(JSON.stringify({jsonrpc:"2.0", id:message.id, result:{ok:true}}) + "\\n");
    }
  });
}
`);
writeFileSync(batch, `@"${process.execPath}" "${helper}" args %*\r\n`);
after(() => {
  // Delete only the uniquely created test directory, after checking its boundary.
  assert.equal(path.dirname(path.resolve(directory)), root);
  assert.ok(path.basename(directory).startsWith("burhan cross-spawn-"));
  rmSync(directory, { recursive: true });
});

const args = ["two words", "a&b", "a|b", "caret^value", 'literal"quote', "trail\\", "%BURHAN_SPAWN_REGRESSION%", "!BURHAN_SPAWN_REGRESSION!", '" & echo unexpected>BURHAN_MARKER.txt & "'];
const options = {
  cwd: directory,
  windowsHide: true,
  env: { ...process.env, BURHAN_SPAWN_REGRESSION: "must-not-expand", "BURHAN_SPAWN_REGRESSION^": "must-not-expand-either" },
};
function readChild(child) {
  return new Promise((resolve, reject) => {
    let stdout = "", stderr = "";
    child.stdout.setEncoding("utf8").on("data", chunk => { stdout += chunk; });
    child.stderr.setEncoding("utf8").on("data", chunk => { stderr += chunk; });
    child.on("error", reject);
    child.on("close", code => {
      if (code !== 0) reject(new Error(`child exited ${code}: ${stderr}`));
      else { try { resolve(JSON.parse(stdout)); } catch (e) { reject(e); } }
    });
  });
}
test("cross-spawn: native executable preserves literal arguments (sync)", () => {
  const result = spawn.sync(process.execPath, [helper, "args", ...args], { ...options, encoding: "utf8" });
  assert.ifError(result.error); assert.equal(result.status, 0); assert.deepEqual(JSON.parse(result.stdout), args);
});
test("cross-spawn: native executable preserves literal arguments (async)", { timeout: 15000 }, async () => {
  assert.deepEqual(await readChild(spawn(process.execPath, [helper, "args", ...args], options)), args);
});
const windowsOnly = { skip: process.platform !== "win32" && "Windows cmd.exe regression; exercised locally on Windows", timeout: 15000 };
test("cross-spawn: batch outside .bin preserves quotes/metacharacters and cannot run extra command (sync)", windowsOnly, () => {
  const result = spawn.sync(batch, args, { ...options, encoding: "utf8" });
  assert.ifError(result.error); assert.equal(result.status, 0); assert.deepEqual(JSON.parse(result.stdout), args);
  assert.equal(existsSync(path.join(directory, "BURHAN_MARKER.txt")), false);
});
test("cross-spawn: batch outside .bin preserves quotes/metacharacters and cannot run extra command (async)", windowsOnly, async () => {
  assert.deepEqual(await readChild(spawn(batch, args, options)), args);
  assert.equal(existsSync(path.join(directory, "BURHAN_MARKER.txt")), false);
});
test("cross-spawn: Windows batch arguments containing line breaks are rejected", windowsOnly, () => {
  assert.throws(() => spawn.sync(batch, ["line\nbreak"], options), TypeError);
  assert.throws(() => spawn(batch, ["line\rbreak"], options), TypeError);
});
test("MCP SDK stdio transport works with patched cross-spawn, using local JSON-RPC only", { timeout: 15000 }, async () => {
  const transport = new StdioClientTransport({ command: process.execPath, args: [helper, "rpc"], stderr: "pipe" });
  let timer;
  try {
    const response = new Promise((resolve, reject) => {
      transport.onmessage = resolve; transport.onerror = reject;
      timer = setTimeout(() => reject(new Error("local MCP response timed out")), 10000);
    });
    await transport.start();
    await transport.send({ jsonrpc: "2.0", id: 1, method: "ping" });
    assert.deepEqual(await response, { jsonrpc: "2.0", id: 1, result: { ok: true } });
  } finally { clearTimeout(timer); await transport.close(); }
});
