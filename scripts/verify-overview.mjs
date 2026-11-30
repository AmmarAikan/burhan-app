// Actual browser playback checks through the installed Playwright MCP server.
import { createRequire } from "node:module";
import { readFile, readdir, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import os from "node:os";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url);
const { Client } = require("@modelcontextprotocol/sdk/client/index.js");
const { StdioClientTransport } = require("@modelcontextprotocol/sdk/client/stdio.js");
const base = process.env.BASE_URL || "http://127.0.0.1:3212";
const tag = process.env.OVERVIEW_VERIFY_TAG || "";
const root = path.resolve("deliverables/overview-3min");
await mkdir(root, { recursive: true });
const edit = JSON.parse(await readFile(root + "/edit.json", "utf8"));
const cache = path.join(os.homedir(), "AppData/Local/npm-cache/_npx");
const cli = process.env.BURHAN_MCP_CLI || (await readdir(cache)).map((n) => path.join(cache, n, "node_modules/@playwright/mcp/cli.js")).find(existsSync);
assert.ok(cli);
const client = new Client({ name: "burhan-final-video-playback", version: "1.0.0" });
const transport = new StdioClientTransport({ command: process.execPath, args: [cli, "--browser", "chrome", "--isolated", "--snapshot-mode", "none", "--redact-url-params", "_vercel_share", "--output-dir", root], cwd: process.cwd(), stderr: "pipe" });
const results = [];
async function run(code) {
  const r = await client.callTool({ name: "browser_run_code_unsafe", arguments: { code: `async(page)=>{page.setDefaultTimeout(15000);${code}}` } }, undefined, { timeout: 90000 });
  const text = r.content.filter((c) => c.type === "text").map((c) => c.text).join("\n");
  const value = text.match(/### Result\n([\s\S]*?)(?:\n###|$)/);
  if (r.isError || !value) throw new Error(text.slice(0, 700));
  return JSON.parse(value[1]);
}
try {
  await client.connect(transport);
  if (process.env.OVERVIEW_PREVIEW_ACCESS_URL)
    await run(`await page.goto(${JSON.stringify(process.env.OVERVIEW_PREVIEW_ACCESS_URL)});return {ok:true};`);
  await run("page.__videoErrors=[];page.__videoFailures=[];page.on('pageerror',e=>page.__videoErrors.push(e.message));page.on('response',r=>{if(r.status()>=400&&r.url().includes('burhan-overview'))page.__videoFailures.push({path:new URL(r.url()).pathname,status:r.status()});});return {ok:true};");
  for (const [name, width, height] of [["desktop",1440,1000],["tablet",820,1180],["mobile",390,844]]) {
    const result = await run(`await page.setViewportSize({width:${width},height:${height}});await page.goto(${JSON.stringify(base + "/demo")});const video=page.getByLabel('فيديو بُرهان 2.0 بصوت بشري',{exact:true});await video.scrollIntoViewIfNeeded();await video.click();await video.evaluate(v=>v.play());await page.waitForFunction(()=>{const v=document.querySelector('.overview-video');return v.currentTime>.3&&(v.webkitAudioDecodedByteCount||0)>0;});const meta=await video.evaluate(v=>({duration:v.duration,width:v.videoWidth,height:v.videoHeight,audioDecoded:v.webkitAudioDecodedByteCount,muted:v.muted,volume:v.volume,cues:v.textTracks[0]?.cues?.length,captionLanguage:v.textTracks[0]?.language}));await video.evaluate(v=>v.pause());await video.screenshot({path:${JSON.stringify(root + "/playback-" + name + ".png")}});return {name:${JSON.stringify(name)},...meta,overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)};`);
    assert.ok(result.duration > 153 && result.duration < 165);
    assert.equal(result.width, 1920);
    assert.equal(result.height, 1080);
    assert.ok(result.audioDecoded > 0);
    assert.equal(result.muted, false);
    assert.equal(result.captionLanguage, "ar");
    assert.ok(result.cues > 25);
    assert.equal(result.overflow, false);
    const caption = await run(`const v=page.locator('.overview-video');await v.evaluate(e=>{e.currentTime=3;e.textTracks[0].mode='showing';});await page.waitForFunction(()=>{const e=document.querySelector('.overview-video');return !e.seeking&&e.textTracks[0]?.activeCues?.length>0;});await v.screenshot({path:${JSON.stringify(root + "/playback-" + name + ".png")}});return await v.evaluate(e=>({mode:e.textTracks[0].mode,text:Array.from(e.textTracks[0].activeCues).map(c=>c.text)}));`);
    assert.equal(caption.mode, "showing");
    assert.ok(caption.text.length > 0);
    result.activeCaption = caption.text;
    results.push(result);
    console.log(JSON.stringify({ checked: name, audioDecoded: result.audioDecoded, cues: result.cues }));
  }
  const samples = [];
  await run("await page.setViewportSize({width:1440,height:1000});return {ok:true};");
  for (const [index, chapter] of edit.chapters.entries()) {
    const at = Math.min(chapter.end - 1, chapter.start + 2.5);
    samples.push(await run(`const video=page.locator('.overview-video');await video.evaluate((v,t)=>{v.currentTime=t;v.textTracks[0].mode='showing';},${at});await page.waitForFunction(()=>{const v=document.querySelector('.overview-video');return !v.seeking&&v.readyState>=2;});await page.waitForTimeout(150);const cue=await video.evaluate(v=>Array.from(v.textTracks[0]?.activeCues||[]).map(c=>c.text));await video.screenshot({path:${JSON.stringify(root + "/synchronized-" + index + ".png")}});return {chapter:${JSON.stringify(chapter.title)},at:${at},cue};`));
  }
  const health = await run("return {runtimeErrors:page.__videoErrors,mediaFailures:page.__videoFailures};");
  assert.deepEqual(health.runtimeErrors, []);
  assert.deepEqual(health.mediaFailures, []);
  await writeFile(root + "/browser-playback" + tag + ".json", JSON.stringify({ base, results, samples, ...health, tool: "Playwright MCP, direct SDK connection", verifiedAt: new Date().toISOString() }, null, 2));
  console.log(JSON.stringify({ passed: true, viewports: results.length, synchronizedSamples: samples.length }));
} finally {
  await client.close();
}
