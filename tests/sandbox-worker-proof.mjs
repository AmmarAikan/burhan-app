// Run ONLY inside the isolated cloud Sandbox, with synthetic fixtures.
import fs from 'node:fs';
import cp from 'node:child_process';
import crypto from 'node:crypto';
const root='/vercel/proof',dir='/vercel/verification';
const fixtures=JSON.parse(fs.readFileSync(root+'/fixtures.json','utf8'));
let cases=0;
function check(input,parts,expected,label) {
 fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir);
 for(const file of ['worker.cjs','web.js'])fs.copyFileSync(root+'/'+file,dir+'/'+file);
 fs.writeFileSync(dir+'/input.json',JSON.stringify(input));
 (parts??[]).forEach((part,i)=>fs.writeFileSync(dir+'/part-'+i,part));
 const result=cp.spawnSync('node',[dir+'/worker.cjs'],{env:{PATH:process.env.PATH,PLAYWRIGHT_BROWSERS_PATH:'/vercel/burhan-tools/browsers'},timeout:50000,maxBuffer:4096});
 const output=JSON.parse(fs.readFileSync(dir+'/result.json','utf8'));
 if(output.passed!==expected||fs.readdirSync(dir).join()!=='result.json'||result.stdout.length||result.stderr.length)throw Error('Case failed: '+label);
 cases++;
}
function tone(seconds,extension) {
 const path=root+'/tone.'+extension;fs.rmSync(path,{force:true});
 const result=cp.spawnSync('ffmpeg',['-v','quiet','-f','lavfi','-i','sine=frequency=440:duration='+seconds,'-ac','1','-ar','16000',path],{timeout:15000,maxBuffer:4096});
 if(result.status!==0)throw Error('Synthetic audio generation failed');return fs.readFileSync(path);
}
function audio(data,format,patch={}) {
 return {kind:'english-four-skills',chunks:1,bytes:data.length,sha256:crypto.createHash('sha256').update(data).digest('hex'),format,...patch};
}
try {
 check({kind:'web',artifacts:fixtures},null,true,'valid original/revised layout');
 const invalid=structuredClone(fixtures);invalid[1].files.css+='\ninput {width:1400px;}';
 check({kind:'web',artifacts:invalid},null,false,'overflow layout');
 const attack=structuredClone(fixtures);attack[0].files.html+='<script>fetch("https://example.com")</script><img src="https://example.com">';
 check({kind:'web',artifacts:attack},null,false,'external resource/script');
 for(const [extension,format] of [['wav','wav'],['mp3','mp3'],['m4a','m4a'],['webm','webm']]) {
  const data=tone(35,extension);check(audio(data,format),[data],true,'decode '+format);
 }
 const short=tone(2,'wav');check(audio(short,'wav'),[short],false,'short audio');
 const long=tone(65,'wav');check(audio(long,'wav'),[long],false,'long audio');
 const valid=tone(35,'wav');check(audio(valid,'wav',{sha256:'0'.repeat(64)}),[valid],false,'wrong original hash');
 check(audio(valid,'mp3'),[valid],false,'mismatched format');
 const corrupt=Buffer.from('RIFF0000WAVEinvalid');check(audio(corrupt,'wav'),[corrupt],false,'corrupt audio');
 const network=cp.spawnSync('curl',['-Is','--max-time','3','https://example.com'],{timeout:5000,maxBuffer:4096});
 if(network.status===0)throw Error('Egress was allowed');
 console.log(JSON.stringify({cases,passed:true,egressBlocked:true,candidateLogsEmpty:true,workerCleanup:true,
  webBundleSha256:crypto.createHash('sha256').update(fs.readFileSync(root+'/web.js')).digest('hex')}));
}catch(error){console.error(error.message);process.exitCode=1}
finally{fs.rmSync(dir,{recursive:true,force:true});for(const f of fs.readdirSync(root))if(f.startsWith('tone.'))fs.rmSync(root+'/'+f,{force:true})}
