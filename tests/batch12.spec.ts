import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs/promises";
import path from "node:path";
import {
  createAssessment,
  submitArtifact,
  type AssessmentTask,
  type Artifact,
} from "../src/lib/assessment/attempt";
import {
  dataTask,
  emptyData,
  checkAnalysis,
  dataStorageKey,
} from "../src/lib/data-task/task";
import {
  englishTask,
  emptyEmail,
  checkEmail,
} from "../src/lib/english-task/task";
import { webTask, starterArtifact } from "../src/lib/web-task/task";
import { analysisFiles, dataRationale } from "./data-fixtures";
import { emailFiles } from "./english-fixtures";
import { completedFour } from "./english-four-fixture";
import { completedProject } from "./project-fixture";
import { completedUiux } from "./uiux-fixture";
import { socCompleted } from "./soc-fixtures";
import { adapters, type AttemptKind } from "../src/lib/cloud/codec";
import { sampleReport } from "../src/lib/report";
import { createSession } from "../src/lib/session";
import { newAttempt, attemptSchema } from "../src/lib/adaptive/attempt";
import {
  adaptiveFallback,
  followUpContext,
} from "../src/lib/adaptive/follow-up";
import type { Plan } from "../src/lib/adaptive/plan";
const evidenceRoot =
  process.env.BURHAN_VALIDATION_DIR ?? "docs/validation/batch12";
const id = "12121212-1212-4212-8212-121212121212";
const at = (n: number) => `2026-12-01T10:0${n}:00.000Z`;
function completed(
  task: AssessmentTask,
  empty: Artifact,
  work: (revised: boolean) => Artifact,
  check: (
    draft: Artifact,
    revised: boolean,
  ) => ReturnType<typeof checkAnalysis>,
) {
  let a = createAssessment(task, empty, id, at(0));
  for (const [i, revised] of [false, true].entries()) {
    const draft = work(revised);
    a = { ...a, draft, rationale: dataRationale };
    a = submitArtifact(
      a,
      task,
      check(draft, revised),
      draft,
      at(i * 2 + 1),
      at(i * 2 + 2),
    );
  }
  return a;
}
function adaptive() {
  const p = (values: number[]): Plan => ({
    rows: {
      search: {
        spend: values[0],
        metric: "conversions",
        target: 10,
        reference: "cpa",
      },
      social: {
        spend: values[1],
        metric: "conversions",
        target: 10,
        reference: "cpa",
      },
      email: {
        spend: values[2],
        metric: "conversions",
        target: 10,
        reference: "cpa",
      },
    },
    rationale: dataRationale,
  });
  const key = { caseId: "riwaq", version: 1 } as const,
    first = p([450, 350, 200]),
    second = p([400, 200, 100]);
  const change = {
    budget: 700,
    channel: "email" as const,
    cap: 100,
    message: "مستجد اصطناعي لاختبار التقرير: تقلصت الميزانية وسقف البريد.",
  };
  const question = adaptiveFallback(
    followUpContext(key, change, first, second),
    "sample",
  );
  return attemptSchema.parse({
    ...newAttempt(key, id, at(0)),
    first: { plan: first, savedAt: at(1) },
    change: { data: change, revealedAt: at(2) },
    second: { plan: second, savedAt: at(3) },
    question,
    answer: sampleReport.answer,
    completedAt: at(4),
  });
}

test("Batch12: actual progress, reload/resume without duplication, device dashboard and navigation", async ({
  page,
}, info) => {
  const writes: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/account") && r.method() !== "GET")
      writes.push(r.url());
  });
  await page.goto(adapters.data.route);
  await page
    .getByRole("button", { name: "ابدأ مهمة تحليل العمليات", exact: true })
    .click();
  const dock = page.getByRole("complementary", {
    name: "تقدم المحاولة الحالية",
    exact: true,
  });
  await expect(dock).toContainText("0%");
  await page.locator("#northNet").fill("114");
  const initial = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    dataStorageKey,
  );
  await page.reload();
  await expect(page.locator("#northNet")).toHaveValue("114");
  await expect(dock).toContainText("0%");
  const files = analysisFiles();
  for (const [field, value] of Object.entries(files))
    if (field !== "priority") await page.locator("#" + field).fill(value);
  await page.locator("#priority").selectOption(files.priority);
  await page.locator("#data-rationale").fill(dataRationale);
  await page
    .getByRole("button", { name: "افحص متطلبات التحليل", exact: true })
    .click();
  await expect(dock).toContainText("0%");
  await page
    .getByRole("button", {
      name: "اعتمد التحليل الأول وأظهر المستجد",
      exact: true,
    })
    .click();
  await expect(dock).toContainText("50%");
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "إنجازاتي",
  );
  await page
    .getByRole("link", { name: "متابعة المحاولة", exact: true })
    .first()
    .click();
  const restored = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    dataStorageKey,
  );
  expect(restored.id).toBe(initial.id);
  expect(restored.artifacts).toHaveLength(1);
  await expect(dock).toContainText("50%");
  await page.screenshot({
    path: `${evidenceRoot}/after/journey-${info.project.name}.png`,
    fullPage: true,
  });
  await page.goto("/tracks");
  await expect(
    page.getByRole("article", { name: "تحليل البيانات", exact: true }),
  ).toContainText("50%");
  await page
    .getByRole("link", { name: "استكشف مستقبل بُرهان", exact: true })
    .click();
  await expect(page).toHaveURL(/\/future$/);
  await expect(page.getByText("رؤية مستقبلية · غير متاح حاليًا")).toBeVisible();
  expect(
    (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze())
      .violations,
  ).toEqual([]);
  expect(writes).toEqual([]);
});

test("Batch12: original UI downloads real PDFs and JSON for every existing task variant", async ({
  page,
}, info) => {
  test.setTimeout(180000);
  test.skip(
    info.project.name !== "desktop",
    "All variants on desktop; sample PDF also exercised on mobile.",
  );
  const fixtures: [AttemptKind, unknown][] = [
    [
      "data",
      completed(
        dataTask,
        emptyData,
        (r) => ({ kind: emptyData.kind, files: analysisFiles(r) }),
        checkAnalysis,
      ),
    ],
    [
      "english",
      completed(
        englishTask,
        emptyEmail,
        (r) => ({ kind: emptyEmail.kind, files: emailFiles(r) }),
        checkEmail,
      ),
    ],
    [
      "web",
      completed(
        webTask,
        starterArtifact,
        () => starterArtifact,
        (_draft, revised) =>
          webTask.evaluationRules
            .filter((r) => revised || !("revisedOnly" in r))
            .map((r) => ({
              id: r.id,
              label: r.label,
              passed: false,
              detail:
                "Synthetic report rendering fixture. Objective check was not executed.",
            })),
      ),
    ],
    ["soc", socCompleted()],
    ["uiux", completedUiux()],
    ["project", completedProject()],
    ["english-four-skills", completedFour()],
    [
      "marketing-classic",
      { ...createSession(), ...sampleReport, step: "report", version: 1 },
    ],
    ["marketing-adaptive", adaptive()],
  ];
  const output = path.resolve(evidenceRoot, "pdf");
  await fs.mkdir(output, { recursive: true });
  const uploads: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST" && !r.url().includes("/__nextjs"))
      uploads.push(r.url());
  });
  await page.goto("/");
  for (const [kind, payload] of fixtures) {
    await page.evaluate(
      ({ key, payload }) => localStorage.setItem(key, JSON.stringify(payload)),
      { key: adapters[kind].key, payload },
    );
    await page.goto(adapters[kind].route);
    const pdfButton = page
      .getByRole("button", { name: "تنزيل PDF", exact: true })
      .first();
    await expect(pdfButton).toBeVisible();
    const download = page.waitForEvent("download");
    await pdfButton.click();
    const pdf = await download;
    await pdf.saveAs(path.join(output, kind + ".pdf"));
    const bytes = await fs.readFile((await pdf.path())!);
    expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
    const jsonDownload = page.waitForEvent("download");
    await page
      .getByRole("button", { name: "تنزيل تقرير JSON", exact: true })
      .first()
      .click();
    expect(
      JSON.parse(
        await fs.readFile((await (await jsonDownload).path())!, "utf8"),
      ),
    ).toBeTruthy();
  }
  await page.goto("/dashboard");
  await page.getByRole("tab", { name: "مساراتي", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "مساراتي", exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: `${evidenceRoot}/after/dashboard-populated-1440.png`,
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: `${evidenceRoot}/after/dashboard-populated-390.png`,
    fullPage: true,
  });
  expect(uploads).toEqual([]);
});

test("Batch12: downloadable synthetic sample and print use PDF bytes, no report POST", async ({
  page,
}, info) => {
  await page.goto("/review/sample");
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "تنزيل PDF", exact: true }).click();
  const pdf = await downloading;
  await pdf.saveAs(`${evidenceRoot}/pdf/sample-${info.project.name}.pdf`);
  expect(
    (await fs.readFile((await pdf.path())!)).subarray(0, 5).toString(),
  ).toBe("%PDF-");
  const popup = page.waitForEvent("popup");
  await page
    .getByRole("button", { name: "طباعة التقرير", exact: true })
    .click();
  const print = await popup;
  await expect(print).toHaveURL(/^blob:/);
  await print.close();
});

test("Batch12: partial long Unicode PDF and recoverable export failure", async ({
  page,
}, info) => {
  const initial = createAssessment(webTask, starterArtifact, id, at(0));
  const rules = webTask.evaluationRules
    .filter((r) => !("revisedOnly" in r))
    .map((r) => ({
      id: r.id,
      label: r.label,
      passed: false,
      detail: "Synthetic export fixture only.",
    }));
  let a = submitArtifact(
    { ...initial, rationale: dataRationale },
    webTask,
    rules,
    initial.draft,
    at(1),
    at(2),
  );
  const source =
    Array.from(
      { length: 200 },
      (_, i) => `<p>English and العربية line ${i + 1}</p>`,
    ).join("\n") + "\n<!-- LONG_CONTENT_END_200 -->";
  a = {
    ...a,
    draft: { ...a.draft, files: { ...a.draft.files, html: source } },
  };
  await page.goto("/");
  await page.evaluate(
    ({ key, a }) => localStorage.setItem(key, JSON.stringify(a)),
    { key: adapters.web.key, a },
  );
  await page.goto(adapters.web.route);
  await page
    .getByRole("button", { name: "عرض تقرير الأدلة الحالي", exact: true })
    .click();
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "تنزيل PDF", exact: true }).click();
  await (
    await downloading
  ).saveAs(`${evidenceRoot}/pdf/partial-long-${info.project.name}.pdf`);
  await page.route("**/fonts/IBMPlexSansArabic-Regular.ttf", (route) =>
    route.abort(),
  );
  await page.reload();
  await page
    .getByRole("button", { name: "عرض تقرير الأدلة الحالي", exact: true })
    .click();
  await page.getByRole("button", { name: "تنزيل PDF", exact: true }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "تعذر إنشاء PDF",
  );
  const json = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "تنزيل تقرير JSON", exact: true })
    .click();
  expect(
    JSON.parse(await fs.readFile((await (await json).path())!, "utf8")).draft
      .files.html,
  ).toContain("LONG_CONTENT_END_200");
});
