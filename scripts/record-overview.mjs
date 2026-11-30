// Real application capture through the installed Playwright MCP server.
// Run only under the local demo-burhan Auth/Firestore emulators, never Vercel.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import os from "node:os";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url);
require("tsx/cjs");
const { solutionHtml, solutionCss } = require("../tests/web-task-fixtures.ts");
const { emailFiles, emailRationale } = require("../tests/english-fixtures.ts");
const { analysisFiles, dataRationale } = require("../tests/data-fixtures.ts");
const { Client } = require("@modelcontextprotocol/sdk/client/index.js");
const { StdioClientTransport } = require("@modelcontextprotocol/sdk/client/stdio.js");
const root = path.resolve("deliverables/overview-3min");
const resumeAccounts = process.env.OVERVIEW_RESUME_ACCOUNTS === "1";
const base = "http://127.0.0.1:3210";
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, "127.0.0.1:9099");
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:8080");
assert.equal(process.env.GCLOUD_PROJECT, "demo-burhan");
assert.ok(!process.env.VERCEL);
await mkdir(root, { recursive: true });
await mkdir(root + "/raw", { recursive: true });
await mkdir(root + "/raw-accounts", { recursive: true });
await mkdir(root + "/stills", { recursive: true });
const cache = path.join(os.homedir(), "AppData/Local/npm-cache/_npx");
const candidates = (await readdir(cache)).map((n) => path.join(cache, n, "node_modules/@playwright/mcp/cli.js"));
const cli = process.env.BURHAN_MCP_CLI || candidates.find((p) => existsSync(p));
assert.ok(cli, "An installed Playwright MCP is required; do not reinstall it");
const config = {
  browser: {
    browserName: "chromium", isolated: true,
    launchOptions: { channel: "chrome", headless: false },
    contextOptions: {
      viewport: { width: 1440, height: 810 },
      recordVideo: { dir: root + (resumeAccounts ? "/raw-accounts" : "/raw"), size: { width: 1440, height: 810 } },
    },
  },
  snapshot: { mode: "none" },
};
await writeFile(root + "/mcp-config.json", JSON.stringify(config));
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--hostname", "127.0.0.1", "--port", "3210"], {
  env: { ...process.env, GEMINI_API_KEY: "", FIREBASE_TEST_MODE: "1", FIREBASE_PROJECT_ID: "demo-burhan", NEXT_PUBLIC_FIREBASE_API_KEY: "demo-emulator-key", NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "127.0.0.1:3210", NEXT_PUBLIC_FIREBASE_PROJECT_ID: "demo-burhan", NEXT_PUBLIC_FIREBASE_APP_ID: "demo-burhan-web", NEXT_PUBLIC_FIREBASE_EMULATOR: "true" },
  stdio: ["ignore", "pipe", "pipe"],
});
let serverOutput = "";
server.stdout.on("data", (d) => { serverOutput += d; });
server.stderr.on("data", (d) => { serverOutput += d; });
const client = new Client({ name: "burhan-overview-real-capture", version: "1.0.0" });
const transport = new StdioClientTransport({ command: process.execPath, args: [cli, "--config", root + "/mcp-config.json", "--snapshot-mode", "none", "--output-dir", root], cwd: process.cwd(), stderr: "pipe" });
const previous = resumeAccounts ? JSON.parse(await readFile(root + "/capture.json", "utf8")) : null;
const shots = previous?.shots ?? [];
const proof = previous ?? { baseCommit: "6f0b406d57ede806c58dc985e7b32e2b247a11da", captureStartedAt: new Date().toISOString(), environment: "local real application + Firebase Emulator; synthetic data only", liveGoogleOAuth: false, liveGeminiRequests: 0, nativeMcpToolsExposed: false, mcpTransport: "direct SDK connection to existing installed server", shots };
if (resumeAccounts) {
  const main = (await readdir(root + "/raw")).find((n) => n.endsWith(".webm"));
  proof.sources = { ...proof.sources, main: root + "/raw/" + main };
}
async function run(code) {
  const result = await client.callTool({ name: "browser_run_code_unsafe", arguments: { code: `async(page)=>{page.setDefaultTimeout(12000);${code}}` } }, undefined, { timeout: 90000 });
  const text = result.content.filter((c) => c.type === "text").map((c) => c.text).join("\n");
  const match = text.match(/### Result\n([\s\S]*?)(?:\n###|$)/);
  if (result.isError || !match) throw new Error("MCP action failed: " + text.slice(0, 1200));
  return JSON.parse(match[1]);
}
async function setup(code) { return run(code + ";return {ok:true};"); }
async function go(route) {
  await setup(`await page.goto(${JSON.stringify(base + route)});await page.locator('main h1').waitFor();await page.evaluate(()=>document.fonts.ready);`);
}
async function shot(name, code = "", hold = 2200) {
  const data = await run(`const begin=Date.now()-page.__overviewEpoch;${code};await page.waitForTimeout(${hold});await page.screenshot({path:${JSON.stringify(root + "/stills/" + name + ".png")}});return {name:${JSON.stringify(name)},start:begin/1000,end:(Date.now()-page.__overviewEpoch)/1000,route:new URL(page.url()).pathname};`);
  shots.push(data);
  data.source = resumeAccounts ? "accounts" : "main";
  await writeFile(root + "/capture.json", JSON.stringify(proof, null, 2));
  console.log(JSON.stringify({ captured: name, seconds: +(data.end - data.start).toFixed(2) }));
}
const scroll = (selector) => `await page.locator(${JSON.stringify(selector)}).scrollIntoViewIfNeeded();await page.waitForTimeout(300);`;
const fillWeb = (revised) => `await page.getByLabel('HTML',{exact:true}).fill(${JSON.stringify(solutionHtml(revised))});await page.waitForTimeout(400);await page.getByLabel('CSS',{exact:true}).fill(${JSON.stringify(solutionCss(revised))});await page.getByLabel(${JSON.stringify(revised ? "تبرير التعديل" : "تبرير الإصلاح")},{exact:true}).fill('أصلحت الحقول والتسميات والتحقق من البريد، وراجعت الهاتف وسهولة الاستخدام على عرض الجوال.');`;
const fillEmail = (revised) => {
  const f = emailFiles(revised);
  return [
    ...[["Subject", "subject"], ["Greeting", "greeting"], ["Email Body", "body"], ["Closing", "closing"]].map(([label, key]) => `await page.getByLabel(${JSON.stringify(label)},{exact:true}).fill(${JSON.stringify(f[key])});`),
    `await page.getByLabel('مرجع الطلب المنظم',{exact:true}).fill(${JSON.stringify(f.orderId)});await page.getByLabel('الموعد التقديري المنظم',{exact:true}).selectOption(${JSON.stringify(f.deliveryDate)});await page.getByLabel('الإجراء المنظم',{exact:true}).selectOption(${JSON.stringify(f.resolution)});`,
    ...(revised ? [`await page.getByRole('checkbox',{name:'انتظار الشحنة',exact:true}).check();await page.getByRole('checkbox',{name:'طلب استرداد المبلغ',exact:true}).check();`] : []),
    `await page.getByLabel(${JSON.stringify(revised ? "تبرير تعديل البريد" : "تبرير الرد الأول")},{exact:true}).fill(${JSON.stringify(emailRationale)});`,
  ].join("");
};
const fillData = (revised) => {
  const f = analysisFiles(revised);
  return Object.entries(f).map(([key, value]) => key === "priority" ? `await page.locator('#priority').selectOption(${JSON.stringify(value)});` : `await page.locator('#${key}').fill(${JSON.stringify(value)});`).join("") + `await page.locator('#data-rationale').fill(${JSON.stringify(dataRationale)});`;
};
try {
  let ready = false;
  for (let i = 0; i < 90; i++) {
    try { if ((await fetch(base)).ok) { ready = true; break; } } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  assert.ok(ready, "Local capture server did not start");
  // Warm compilation before capture; this does not synthesize application state.
  for (const route of ["/tracks", "/simulation", "/review/sample", "/tracks/web-development/tasks/registration", "/tracks/english/tasks/customer-email", "/tracks/data/tasks/operations-analysis", "/dashboard"]) await fetch(base + route);
  await client.connect(transport);
  proof.mcpToolCount = (await client.listTools()).tools.length;
  await setup(`page.__overviewEpoch=Date.now();page.__overviewErrors=[];page.__overviewResponses=[];page.on('pageerror',e=>page.__overviewErrors.push(e.message.slice(0,120)));page.on('response',r=>{if(r.url().includes('/api/'))page.__overviewResponses.push({path:new URL(r.url()).pathname,status:r.status()});});await page.context().route('**/*',r=>{const u=new URL(r.request().url());const local=['127.0.0.1','localhost'].includes(u.hostname);const sdk=r.request().method()==='GET'&&['apis.google.com','www.gstatic.com'].includes(u.hostname);return local||sdk?r.continue():r.abort();});await page.context().addInitScript(()=>{addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='nextjs-portal{display:none!important}';document.head.append(s);});});`);
  if (!resumeAccounts) {
  await go("/");
  await shot("01-home");
  await shot("02-home-value", "await page.mouse.wheel(0,250);await page.waitForTimeout(500);", 2600);
  await setup("await page.getByRole('heading',{level:2}).first().scrollIntoViewIfNeeded();");
  await shot("03-problem");
  await go("/review/sample");
  await shot("04-evidence-preview", "await page.mouse.wheel(0,300);await page.waitForTimeout(500);");
  await go("/tracks");
  await shot("05-tracks-ready", "await page.getByRole('article',{name:'التسويق الرقمي',exact:true}).scrollIntoViewIfNeeded();");
  await shot("06-tracks-four", "await page.getByRole('article',{name:'اللغة الإنجليزية المهنية',exact:true}).scrollIntoViewIfNeeded();");
  await shot("07-tracks-planned", "await page.locator('main article').last().scrollIntoViewIfNeeded();");
  await go("/simulation");
  let selected;
  for (let attempt = 0; attempt < 15; attempt++) {
    selected = await run(`const res=page.waitForResponse(r=>r.url().endsWith('/api/adaptive-simulation')&&r.request().method()==='POST');await page.getByRole('button',{name:'ابدأ المحاولة التكيفية'}).click();const key=await (await res).json();await page.locator('#spend-search').waitFor();return key;`);
    if (selected.caseId === "riwaq") break;
    await client.callTool({ name: "browser_run_code_unsafe", arguments: { code: "async(page)=>{await page.getByRole('button',{name:'بدء محاولة جديدة',exact:true}).click();}" } });
    await client.callTool({ name: "browser_handle_dialog", arguments: { accept: true } });
  }
  assert.equal(selected.caseId, "riwaq", "The human narration specifies 1000 then 700 dollars");
  proof.campaignCase = selected.caseId;
  const amounts = { riwaq: [[450,350,200],[400,200,100]], madar: [[240,540,420],[120,400,320]], siraj: [[560,280,560],[420,140,420]] }[selected.caseId];
  assert.ok(amounts);
  const fillCampaign = (revised) => ["search", "social", "email"].map((id, i) => `await page.locator('#spend-${id}').fill('${amounts[revised ? 1 : 0][i]}');await page.locator('#metric-${id}').selectOption('${revised ? "cpa" : "conversions"}');await page.locator('#target-${id}').fill('${revised ? "18.5" : "10"}');await page.locator('#reference-${id}').selectOption('${revised ? "cpa" : "conversions"}');await page.waitForTimeout(250);`).join("") + `await page.getByLabel('${revised ? "تبرير التعديل" : "تبرير الخطة"}',{exact:false}).fill('راجعت التحويلات وتكلفة الشراء السابقة، ووزعت الميزانية وفق القيود مع الاحتفاظ بمؤشرات واضحة قابلة للمراجعة.');`;
  await shot("08-marketing-first", fillCampaign(false), 2400);
  await setup("await page.getByRole('button',{name:'احفظ الخطة الأولى'}).click();await page.getByLabel('مستجد الحملة').waitFor();await page.getByLabel('مستجد الحملة').scrollIntoViewIfNeeded();");
  await shot("09-marketing-event");
  await shot("10-marketing-revision", fillCampaign(true), 2400);
  await setup("await page.getByRole('button',{name:'احفظ الخطة المعدّلة'}).click();await page.getByRole('button',{name:'اعرض سؤال المتابعة'}).click();await page.getByLabel('إجابتك على سؤال المتابعة').waitFor();");
  await shot("11-marketing-question", "await page.getByLabel('إجابتك على سؤال المتابعة').fill('سأقارن تكلفة التحويل وحجمه خلال فترة ثابتة، مع مراعاة حجم العينة والجمهور قبل تفسير تغير الأداء أو استنتاج السببية.');");
  await setup("await page.getByRole('button',{name:'أكمل المحاولة واعرض الأدلة'}).click();await page.getByRole('heading',{name:'تقرير الأدلة',exact:true}).waitFor();");
  await shot("12-marketing-report", "await page.getByRole('heading',{name:'فحوص القواعد',exact:true}).scrollIntoViewIfNeeded();");
  await go("/tracks/web-development/tasks/registration");
  await setup("await page.getByRole('button',{name:'ابدأ المهمة العملية',exact:true}).click();");
  await shot("13-web-editor", fillWeb(false) + scroll("#source-html"), 2400);
  await setup("await page.getByRole('button',{name:'شغّل الفحوص الموضوعية'}).click();await page.getByTestId('check-email').scrollIntoViewIfNeeded();");
  await shot("14-web-checks");
  await setup("await page.getByRole('button',{name:'ثبّت النسخة الأولى وأظهر المستجد'}).click();await page.getByRole('region',{name:'مستجد المهمة'}).scrollIntoViewIfNeeded();");
  await shot("15-web-mobile-event");
  await setup(fillWeb(true) + "await page.getByRole('button',{name:'شغّل الفحوص الموضوعية'}).click();await page.getByRole('button',{name:'ثبّت النسخة المعدّلة واعرض التقرير'}).click();await page.getByRole('heading',{name:'تقرير أدلة مهمة الويب',exact:true}).waitFor();");
  await go("/tracks/english/tasks/customer-email");
  await setup("await page.getByRole('button',{name:'ابدأ مهمة البريد المهني',exact:true}).click();");
  await shot("16-english-first", fillEmail(false) + "await page.getByLabel('Email Body',{exact:true}).scrollIntoViewIfNeeded();");
  await setup("await page.getByRole('button',{name:'افحص متطلبات البريد',exact:true}).click();await page.getByRole('button',{name:'اعتمد الرسالة الأولى وأظهر المستجد'}).click();await page.getByRole('region',{name:'مستجد البريد'}).scrollIntoViewIfNeeded();");
  await shot("17-english-event");
  await shot("18-english-revision", fillEmail(true) + "await page.getByLabel('Email Body',{exact:true}).scrollIntoViewIfNeeded();");
  await setup("await page.getByRole('button',{name:'افحص متطلبات البريد',exact:true}).click();await page.getByRole('button',{name:'اعتمد الرسالة المعدلة واعرض التقرير'}).click();await page.getByRole('article',{name:'Initial email'}).scrollIntoViewIfNeeded();");
  await shot("19-english-report", "await page.mouse.wheel(0,220);await page.waitForTimeout(450);");
  await go("/tracks/data/tasks/operations-analysis");
  await shot("20-data-source", "await page.getByRole('table').first().scrollIntoViewIfNeeded();");
  await setup("await page.getByRole('button',{name:'ابدأ مهمة تحليل العمليات',exact:true}).click();");
  await shot("21-data-first", fillData(false) + scroll("#priority"));
  await setup("await page.getByRole('button',{name:'افحص متطلبات التحليل',exact:true}).click();await page.getByRole('button',{name:'اعتمد التحليل الأول وأظهر المستجد'}).click();await page.getByRole('region',{name:'مستجد البيانات'}).scrollIntoViewIfNeeded();");
  await shot("22-data-correction");
  await setup(fillData(true) + "await page.getByRole('button',{name:'افحص متطلبات التحليل',exact:true}).click();await page.getByRole('button',{name:'اعتمد التحليل المعدل واعرض التقرير'}).click();await page.getByRole('region',{name:'تغير الأولوية',exact:true}).scrollIntoViewIfNeeded();");
  await shot("23-data-report");
  await go("/dashboard");
  await setup("await page.getByRole('button',{name:'المتابعة باستخدام Google',exact:true}).waitFor();");
  await shot("24-account-signin");
  } else {
    // Preserve completed takes; rebuild only two local synthetic attempts.
    await go('/tracks/web-development/tasks/registration');
    await setup("await page.getByRole('button',{name:'ابدأ المهمة العملية',exact:true}).click();" + fillWeb(false) + "await page.getByRole('button',{name:'شغّل الفحوص الموضوعية'}).click();await page.getByRole('button',{name:'ثبّت النسخة الأولى وأظهر المستجد'}).click();" + fillWeb(true) + "await page.getByRole('button',{name:'شغّل الفحوص الموضوعية'}).click();await page.getByRole('button',{name:'ثبّت النسخة المعدّلة واعرض التقرير'}).click();");
    await go('/tracks/data/tasks/operations-analysis');
    await setup("await page.getByRole('button',{name:'ابدأ مهمة تحليل العمليات',exact:true}).click();" + fillData(false) + "await page.getByRole('button',{name:'افحص متطلبات التحليل',exact:true}).click();await page.getByRole('button',{name:'اعتمد التحليل الأول وأظهر المستجد'}).click();" + fillData(true) + "await page.getByRole('button',{name:'افحص متطلبات التحليل',exact:true}).click();await page.getByRole('button',{name:'اعتمد التحليل المعدل واعرض التقرير'}).click();");
    await go('/dashboard');
  }
  await setup("const pending=page.waitForEvent('popup');await page.getByRole('button',{name:'المتابعة باستخدام Google',exact:true}).click();const popup=await pending;await popup.waitForLoadState('domcontentloaded');await popup.getByRole('button',{name:/Add new account/i}).click();await popup.locator('#email-input').fill('video-demo@example.test');if(await popup.locator('#display-name-input').count())await popup.locator('#display-name-input').fill('مرشح تجريبي');await popup.getByRole('button',{name:/Sign in/i}).click();await page.getByRole('region',{name:'الملف الشخصي'}).waitFor();await page.getByRole('button',{name:'تخطي النقل',exact:true}).click();await page.getByRole('button',{name:'فحص محاولات الجهاز',exact:true}).click();");
  for (const kind of ["التسويق التكيفي", "تطوير الويب", "الإنجليزية المهنية"]) {
    await setup(`const b=page.getByRole('button',{name:${JSON.stringify("مراجعة حفظ: " + kind)},exact:true});if(await b.count()){await b.click();await page.getByRole('button',{name:'أوافق على رفع هذه المحاولة',exact:true}).click();await page.getByRole('status').filter({hasText:'حُفظت المحاولة لحسابك'}).waitFor();}`);
  }
  await setup("await page.getByRole('button',{name:'مراجعة حفظ: تحليل البيانات',exact:true}).click();await page.getByRole('region',{name:'مراجعة البيانات قبل النقل'}).scrollIntoViewIfNeeded();");
  await shot("25-account-consent", "await page.getByRole('button',{name:'أوافق على رفع هذه المحاولة',exact:true}).click();await page.getByRole('status').filter({hasText:'حُفظت المحاولة لحسابك'}).waitFor();");
  await setup("await page.reload();await page.getByRole('button',{name:'فتح المحاولة والتقرير: تحليل البيانات',exact:true}).waitFor();await page.getByRole('button',{name:'فتح المحاولة والتقرير: تحليل البيانات',exact:true}).scrollIntoViewIfNeeded();");
  await shot("26-account-saved");
  await setup("await page.getByRole('button',{name:'فتح المحاولة والتقرير: تحليل البيانات',exact:true}).click();await page.getByRole('button',{name:'استكمال المحاولة على هذا الجهاز',exact:true}).waitFor();");
  await shot("27-account-json", `const downloaded=page.waitForEvent('download');await page.getByRole('button',{name:'تنزيل تقرير JSON',exact:true}).first().click();const d=await downloaded;await d.saveAs(${JSON.stringify(root + "/synthetic-cloud-report.json")});`);
  await go("/");
  await shot("28-closing", "await page.evaluate(()=>scrollTo(0,0));", 3200);
  const final = await run("return {runtimeErrors:page.__overviewErrors,apiResponses:page.__overviewResponses};");
  Object.assign(proof, final);
  const cloud = JSON.parse(await readFile(root + "/synthetic-cloud-report.json", "utf8"));
  proof.downloadedReportComplete = cloud.report?.complete ?? null;
  await client.callTool({ name: "browser_close", arguments: {} });
  const rawDir = root + (resumeAccounts ? '/raw-accounts' : '/raw');
  const { stat } = await import('node:fs/promises');
  const rawFiles = await Promise.all((await readdir(rawDir)).filter((n) => n.endsWith('.webm')).map(async name => ({ name, size: (await stat(rawDir + '/' + name)).size })));
  const rawFile = rawFiles.sort((a,b) => b.size-a.size)[0].name;
  proof.sources = { ...proof.sources, [resumeAccounts ? 'accounts' : 'main']: rawDir + '/' + rawFile };
  await writeFile(root + "/capture.json", JSON.stringify(proof, null, 2));
  console.log(JSON.stringify({ complete: true, shots: shots.length, runtimeErrors: final.runtimeErrors }));
} finally {
  await client.close().catch(() => {});
  server.kill();
  await writeFile(root + "/local-server.log", serverOutput);
}
