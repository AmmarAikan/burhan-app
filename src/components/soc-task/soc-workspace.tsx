"use client";
import { useState } from "react";
import Link from "next/link";
import {
  createAssessment,
  submitArtifact,
  type Artifact,
  type AssessmentAttempt,
  type ObjectiveCheck,
} from "@/lib/assessment/attempt";
import {
  checkSoc,
  emptySoc,
  ids,
  readSoc,
  socTask,
  type SocFiles,
} from "@/lib/soc-task/task";
import { visibleEvents } from "@/lib/soc-task/scenario";
import { saveSocAttempt, useSocAttempt } from "@/lib/soc-task/store";
import { AccountSaveLink } from "../account/save-link";
import { LogExplorer } from "./log-explorer";
import { InvestigationForm } from "./investigation-form";
import { SocReport } from "./soc-report";
import styles from "./soc.module.css";
type CheckRun = {
  attemptId: string;
  stage: number;
  artifact: Artifact;
  checks: ObjectiveCheck[];
  at: string;
};
export function SocWorkspace() {
  const { attempt, storage } = useSocAttempt();
  const [result, setResult] = useState<CheckRun | null>(null),
    [error, setError] = useState("");
  const [report, setReport] = useState(false),
    [restart, setRestart] = useState(false);
  const revised = !!attempt?.artifacts.length,
    complete = attempt?.artifacts.length === 2;
  const current =
    !!attempt &&
    !!result &&
    result.attemptId === attempt.id &&
    result.stage === attempt.artifacts.length &&
    JSON.stringify(result.artifact) === JSON.stringify(attempt.draft);
  function start() {
    try {
      saveSocAttempt(() =>
        createAssessment(
          socTask,
          emptySoc,
          crypto.randomUUID(),
          new Date().toISOString(),
        ),
      );
      setResult(null);
      setReport(false);
      setRestart(false);
      setError("");
    } catch {
      setError(
        "تعذر بدء المحاولة. أعد تحميل الصفحة وراجع إمكانية الحفظ المحلي.",
      );
    }
  }
  function change(update: (a: AssessmentAttempt) => AssessmentAttempt) {
    try {
      saveSocAttempt((a) => {
        if (!a || a.id !== attempt?.id || a.artifacts.length === 2)
          throw new Error();
        return update(a);
      });
      setError("");
    } catch {
      setError(
        "لم يُحفظ التعديل؛ راجع حدود الحقول ومراجع السجلات، أو أعد التحميل إذا تغيرت المحاولة في تبويب آخر.",
      );
    }
  }
  function edit(field: keyof SocFiles, value: string) {
    change((a) => ({
      ...a,
      ...(field === "reason" ? { rationale: value } : {}),
      draft: { ...a.draft, files: { ...a.draft.files, [field]: value } },
    }));
  }
  function run() {
    if (!attempt) return;
    try {
      setResult({
        attemptId: attempt.id,
        stage: attempt.artifacts.length,
        artifact: structuredClone(attempt.draft),
        checks: checkSoc(attempt.draft, revised),
        at: new Date().toISOString(),
      });
      setError("");
    } catch {
      setError("تعذر فحص البيانات؛ راجع بنية المحاولة ومراجعها.");
    }
  }
  function submit() {
    if (!attempt || !result || !current) return;
    if (attempt.rationale.trim().length < 20) {
      setError(
        "اكتب تبرير التصنيف والخطورة من 20 حرفًا على الأقل قبل الاعتماد.",
      );
      return;
    }
    try {
      saveSocAttempt((a) => {
        if (!a || a.id !== attempt.id) throw new Error();
        const next = submitArtifact(
          a,
          socTask,
          result.checks,
          result.artifact,
          result.at,
          new Date().toISOString(),
        );
        return revised
          ? next
          : {
              ...next,
              draft: {
                ...next.draft,
                files: { ...next.draft.files, reason: "", change: "" },
              },
            };
      });
      setResult(null);
      setError("");
      if (revised) setReport(true);
    } catch {
      setError("لا تطابق نتائج الفحص النسخة الحالية. أعد الفحص قبل الاعتماد.");
    }
  }
  return (
    <main id="main" className={`page-width ${styles.page}`}>
      <AccountSaveLink kind="soc" />
      <Link className="text-link" href="/tracks/cyber">
        العودة إلى مسار الأمن السيبراني
      </Link>
      <header className={styles.header}>
        <p>مساحة محلل SOC · المستوى الأول L1 · CASE SOC-LAB-01</p>
        <h1 dir="ltr">{socTask.title}</h1>
        <p>
          أنت محلل مناوب في رِواق للتقنية. افحص سجلات اصطناعية، وابنِ تفسيرًا قابلًا
          للمراجعة قبل اقتراح التصعيد أو الاحتواء.
        </p>
      </header>
      <p className={styles.notice}>
        بيانات اصطناعية فقط · لا اتصال بأجهزة أو نطاقات ولا تنفيذ أوامر · الفحوص
        بنيوية؛ جودة التحقيق للمراجعة البشرية.
      </p>
      {storage === "invalid" && (
        <p role="alert" className={styles.error}>
          نسخة SOC المحلية غير صالحة أو متلاعب بمراجعها أو من إصدار غير مدعوم.
          لم تُستبدل تلقائيًا.
        </p>
      )}
      {storage === "unavailable" && (
        <p role="alert" className={styles.error}>
          الحفظ المحلي غير متاح أو ممتلئ. يمكنك المتابعة في هذه الجلسة، لكن
          الاستعادة بعد إغلاقها غير مضمونة.
        </p>
      )}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      {!attempt ? (
        <section className={styles.panel}>
          <h2>موجز المهمة</h2>
          <p>
            تنبيهان وسجلات من أربعة مصادر. قد يكون بعض النشاط اعتياديًا؛ راجع
            الجلسة والحساب والعملية قبل ربط الأحداث.
          </p>
          <h3>متطلبات التحقيق</h3>
          <ul>
            {socTask.requirements.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <h3>حدود المهمة</h3>
          <ul>
            {socTask.constraints.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <button
            type="button"
            className="button primary"
            onClick={() => (storage === "invalid" ? setRestart(true) : start())}
          >
            ابدأ تحقيق SOC
          </button>
        </section>
      ) : (
        <>
          <ol className={styles.nav} aria-label="مراحل التحقيق">
            <li aria-current={!revised ? "step" : undefined}>
              1. التحقيق الأول
            </li>
            <li aria-current={revised && !complete ? "step" : undefined}>
              2. المستجد ومراجعة القرار
            </li>
            <li aria-current={complete ? "step" : undefined}>
              3. تقرير الأدلة
            </li>
          </ol>
          {revised && !report && !complete && (
            <section
              className={styles.notice + " " + styles.event}
              aria-label="مستجد تحقيق SOC"
            >
              <h2>دفعة تحقيق جديدة</h2>
              <p>{socTask.unexpectedEvent.text}</p>
              <ul>
                {socTask.unexpectedEvent.requirements.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
              <p>
                التحقيق الأول محفوظ مستقلًا. بياناته في المسودة للمراجعة؛ اكتب
                تبريرًا جديدًا وفسر ما تغير.
              </p>
            </section>
          )}
          {report || complete ? (
            <>
              <SocReport attempt={attempt} />
              {!complete && (
                <button
                  className="button"
                  type="button"
                  onClick={() => setReport(false)}
                >
                  العودة إلى مساحة التحقيق
                </button>
              )}
            </>
          ) : (
            <>
              <nav className={styles.nav} aria-label="أقسام مساحة SOC">
                <a href="#soc-logs">السجلات</a>
                <a href="#soc-timeline">الخط الزمني</a>
                <a href="#soc-analysis">التحليل</a>
                <a href="#soc-decision">القرار والاستجابة</a>
              </nav>
              <LogExplorer
                events={visibleEvents(revised)}
                selected={readSoc(attempt.draft).evidence}
                toggle={(id) => {
                  const values = ids(attempt.draft.files.evidence);
                  edit(
                    "evidence",
                    (values.includes(id)
                      ? values.filter((v) => v !== id)
                      : [...values, id]
                    ).join("\n"),
                  );
                }}
              />
              <InvestigationForm
                artifact={attempt.draft}
                events={visibleEvents(revised)}
                revised={revised}
                edit={edit}
              />
              <section className={styles.panel} aria-label="فحوص تحقيق SOC">
                <h2>الفحوص الحتمية</h2>
                <p>
                  يمكن تثبيت نسخة لم تجتز بعض الفحوص، وتبقى الإخفاقات في
                  تقريرها. اكتمال المرحلتين لا يعني صحة التحقيق.
                </p>
                <button className="button" type="button" onClick={run}>
                  افحص متطلبات التحقيق
                </button>
                {!current ? (
                  <p role="status">
                    لم تُفحص النسخة الحالية أو تغيرت بياناتها. أعد الفحص قبل
                    الاعتماد.
                  </p>
                ) : (
                  <>
                    <p role="status">
                      {result!.checks.filter((c) => c.passed).length} من{" "}
                      {result!.checks.length} فحوص بنيوية ناجحة؛ الجودة المهنية
                      للمراجع البشري.
                    </p>
                    <ul className={styles.checks}>
                      {result!.checks.map((c) => (
                        <li key={c.id} data-testid={`soc-check-${c.id}`}>
                          <strong
                            className={c.passed ? styles.pass : styles.fail}
                          >
                            {c.passed ? "اجتاز" : "لم يجتز"}
                          </strong>{" "}
                          — {c.label}
                          <small>{c.detail}</small>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                <div className={styles.actions + " " + styles.submit}>
                  <button
                    type="button"
                    className="button primary"
                    disabled={!current}
                    onClick={submit}
                  >
                    {revised
                      ? "اعتمد التحقيق المعدل واعرض التقرير"
                      : "اعتمد التحقيق الأول وأظهر المستجد"}
                  </button>
                  <button
                    type="button"
                    className="button"
                    onClick={() => setReport(true)}
                  >
                    عرض تقرير التحقيق الحالي
                  </button>
                </div>
              </section>
            </>
          )}
          <button
            className="button"
            type="button"
            onClick={() => setRestart(true)}
          >
            بدء محاولة SOC جديدة
          </button>
        </>
      )}
      {restart && (
        <section
          className={styles.panel}
          aria-label="تأكيد بدء محاولة SOC جديدة"
        >
          <h2>استبدال نسخة SOC المحلية فقط؟</h2>
          <p>
            سينشئ هذا سجلًا جديدًا لهذه المهمة على هذا الجهاز. نزّل التقرير إن أردت
            الاحتفاظ به؛ لا يغير محاولات المسارات الأخرى أو النسخ السحابية.
          </p>
          <div className={styles.actions}>
            <button type="button" className="button primary" onClick={start}>
              أوافق على بدء محاولة SOC جديدة
            </button>
            <button
              type="button"
              className="button"
              onClick={() => setRestart(false)}
            >
              إلغاء البدء الجديد
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
