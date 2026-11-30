import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const manifest = JSON.parse(await readFile("docs/OVERVIEW_VIDEO_VERIFICATION.json", "utf8"));
const video = await readFile(manifest.file);
assert.equal(createHash("sha256").update(video).digest("hex"), manifest.sha256);
assert.equal(video.length, manifest.bytes);
assert.ok(video.length < 75_000_000);
assert.ok(manifest.duration > 153 && manifest.duration < 165);
assert.equal(manifest.streams.length, 2);
const image = manifest.streams.find((s) => s.codec_type === "video");
const sound = manifest.streams.find((s) => s.codec_type === "audio");
assert.equal(image.codec_name, "h264");
assert.equal(image.width, 1920);
assert.equal(image.height, 1080);
assert.equal(sound.codec_name, "aac");
assert.ok(Math.abs(+image.duration - +sound.duration) < .1);
assert.equal(manifest.chapters.length, 8);
assert.equal(manifest.chapters[0].start, 0);
const document = await readFile("docs/OVERVIEW_NARRATION_AR.md", "utf8");
const sections = document.split(/^## .+$/m).slice(1).join(" ");
const vtt = (await readFile("public/burhan-overview-ar.vtt", "utf8")).replace(/\r\n/g, "\n");
assert.ok(vtt.startsWith("WEBVTT\n\n"));
const blocks = vtt.trim().split(/\n\n/).slice(1);
assert.ok(blocks.length > 25);
const seconds = (s) => s.split(":").reduce((n, x) => n * 60 + Number(x), 0);
let end = 0;
const words = [];
for (const block of blocks) {
  const lines = block.split("\n");
  const match = lines[1].match(/^(\d{2}:\d{2}:\d{2}\.\d{3}) --> (\d{2}:\d{2}:\d{2}\.\d{3})/);
  assert.ok(match);
  const start = seconds(match[1]);
  assert.ok(start >= end);
  end = seconds(match[2]);
  assert.ok(end > start && end <= manifest.duration);
  words.push(lines.slice(2).join(" "));
}
const normalize = (s) => s.replace(/\s+/g, "");
assert.equal(normalize(words.join(" ")), normalize(sections));
const oldHashes = {
  "burhan-demo.mp4": "c7f3d5ea32abfdb3c527f755c25fed3555aec8c112f429cf4443bbd81575f12e",
  "burhan-demo-narrated.mp4": "f390520229b8d7de70fa9f1c817c6558b96eb18adc6df7430f4072580a4c0e53",
  "burhan-demo-ar.vtt": "715be95525c154179a5088983bfd04b60b65e0a039171ff92461386dbdea68e5",
};
for (const [file, hash] of Object.entries(oldHashes))
  assert.equal(createHash("sha256").update(await readFile("public/" + file)).digest("hex"), hash);
console.log(JSON.stringify({ ok: true, duration: manifest.duration, bytes: video.length, captions: blocks.length, exactUserTranscript: true, legacyAssetsUnchanged: true }));
