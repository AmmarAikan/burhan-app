// Trusted programs only. Candidate data enters via writeFiles, never command args,
// stdout/stderr, environment variables or snapshots. Fixed paths prevent traversal.
export const WORKER = String.raw`
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const {spawnSync} = require('node:child_process');
const dir='/vercel/verification';
async function main() {
 const input=JSON.parse(fs.readFileSync(dir+'/input.json','utf8'));
 let passed=false;
 if(input.kind==='web') {
  const {chromium}=require('/vercel/burhan-tools/node_modules/playwright-core');
  const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  try {
   const page=await browser.newPage();
   await page.route('**/*', r=>r.abort());
   await page.setContent('<!doctype html><html><body></body></html>');
   await page.addScriptTag({content:fs.readFileSync(dir+'/web.js','utf8')});
   const checks=await page.evaluate(async artifacts=>{
    const results=[];
    for(let i=0;i<2;i++) results.push(await BurhanWebVerifier.runWebChecks(artifacts[i],i===1));
    return results.map(list=>list.length>0&&list.every(c=>c.passed));
   },input.artifacts);
   passed=checks.length===2&&checks.every(Boolean);
  } finally {await browser.close()}
 } else if(input.kind==='english-four-skills') {
  const parts=[];
  for(let i=0;i<input.chunks;i++) parts.push(fs.readFileSync(dir+'/part-'+i));
  const audio=Buffer.concat(parts);
  if(audio.length!==input.bytes||createHash('sha256').update(audio).digest('hex')!==input.sha256) throw Error('invalid-audio');
  const text=(a,b)=>audio.subarray(a,b).toString('latin1');
  const format=text(0,4)==='RIFF'&&text(8,12)==='WAVE'?'wav':text(0,3)==='ID3'||(audio[0]===255&&(audio[1]&224)===224&&(audio[1]&6)!==0)?'mp3':text(4,8)==='ftyp'?'m4a':audio[0]===26&&audio[1]===69&&audio[2]===223&&audio[3]===163?'webm':null;
  if(format!==input.format)throw Error('invalid-audio');
  fs.writeFileSync(dir+'/audio',audio);
  const probe=spawnSync('ffprobe',['-v','quiet','-protocol_whitelist','file,pipe','-show_entries','stream=codec_type','-of','json',dir+'/audio'],{timeout:10000,maxBuffer:8192});
  const streams=probe.status===0?JSON.parse(probe.stdout.toString()).streams:[];
  if(!streams.length||streams.some(s=>s.codec_type!=='audio')) throw Error('invalid-audio');
  // Decode the complete original, bounded to 61s/1.96MB. Headers alone never pass.
  const decoded=spawnSync('ffmpeg',['-v','quiet','-xerror','-nostdin','-threads','1','-protocol_whitelist','file,pipe','-i',dir+'/audio','-map','0:a:0','-vn','-ac','1','-ar','16000','-t','61','-f','s16le','pipe:1'],{timeout:20000,maxBuffer:2000000});
  const duration=decoded.stdout.length/32000;
  passed=decoded.status===0&&duration>=30&&duration<=60;
 }
 fs.writeFileSync(dir+'/result.json',JSON.stringify({passed}));
}
main().catch(()=>{fs.writeFileSync(dir+'/result.json','{"passed":false}');process.exitCode=1}).finally(()=>{
 for(const f of fs.readdirSync(dir)) if(f!=='result.json') fs.rmSync(dir+'/'+f,{force:true});
});
`;
