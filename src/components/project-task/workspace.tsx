"use client";
import Link from "next/link";
import { useState } from "react";
import { createAssessment, type Artifact } from "@/lib/assessment/attempt";
import {
  projectTask,
  emptyProject,
  projectStorageKey,
  projectAttemptSchema,
  readProject,
  checkProject,
  commitProject,
  scheduleProject,
  team,
} from "@/lib/project-task/task";
import {
  useProjectAttempt,
  saveProjectAttempt,
} from "@/lib/project-task/store";
import { AccountSaveLink } from "../account/save-link";
import { ProjectEditor } from "./planner";
import { ProjectSchedule, ProjectReport } from "./report";
import styles from "./project.module.css";
export function ProjectWorkspace() {
  const { attempt, storage } = useProjectAttempt();
  const [error, setError] = useState(""),
    [restart, setRestart] = useState(false),
    [consent, setConsent] = useState(false),
    [report, setReport] = useState(false),
    [checked, setChecked] = useState<{ artifact: Artifact; at: string } | null>(
      null,
    );
  const complete = attempt?.artifacts.length === 2,
    revised = attempt?.artifacts.length === 1,
    fresh =
      !!checked &&
      JSON.stringify(checked.artifact) === JSON.stringify(attempt?.draft);
  function start() {
    try {
      if ((attempt || storage === "invalid") && !consent)
        throw Error("وافق على حفظ السابقة احتياطيًا قبل بدء نسخة جديدة.");
      let raw: string | null = null;
      try {
        raw = localStorage.getItem(projectStorageKey);
      } catch {
        /* Memory only. */
      }
      if (raw !== null)
        localStorage.setItem(
          "burhan:restore-backup:project:" + crypto.randomUUID(),
          raw,
        );
      saveProjectAttempt(() =>
        createAssessment(
          projectTask,
          structuredClone(emptyProject),
          crypto.randomUUID(),
          new Date().toISOString(),
        ),
      );
      setChecked(null);
      setError("");
      setRestart(false);
      setConsent(false);
      setReport(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر البدء دون فقد بيانات.");
    }
  }
  function change(artifact: Artifact) {
    try {
      saveProjectAttempt((a) => {
        if (
          !a ||
          a.id !== attempt?.id ||
          a.artifacts.length !== attempt.artifacts.length ||
          a.artifacts.length === 2
        )
          throw Error("تغيرت المحاولة؛ أعد التحميل.");
        return projectAttemptSchema.parse({
          ...a,
          draft: artifact,
          rationale: artifact.files.explanation,
        });
      });
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر حفظ التعديل.");
    }
  }
  function submit() {
    try {
      if (!checked || !fresh)
        throw Error("أعد فحص الخطة الحالية قبل اعتمادها.");
      saveProjectAttempt((a) => {
        if (!a || a.id !== attempt?.id) throw Error("تغيرت المحاولة.");
        return commitProject(
          a,
          checked.artifact,
          checked.at,
          new Date().toISOString(),
        );
      });
      setChecked(null);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر تثبيت الخطة.");
    }
  }
  return (
    <main id="main" dir="rtl" className={`page-width ${styles.page}`}>
      <AccountSaveLink kind="project" />
      <Link href="/tracks/projects">مسار إدارة المشاريع</Link>
      <header className={styles.hero}>
        <p>Project Management · مبتدئ · الإصدار 1</p>
        <h1>إدارة مشروع إطلاق منصة فعاليات</h1>
        <p>خطّط الجدول والموارد والمخاطر، ثم تعامل مع أزمة وفسّر المفاضلات.</p>
      </header>
      <aside className={styles.notice}>
        شركة وفريق وبيانات اصطناعية. حفظ محلي كزائر، وسحابي اختياري بموافقتك.
        الفحوص حسابية وبنيوية؛ لا تقييم آلي للقيادة أو جودة القرار ولا إثبات
        هوية أو شهادة.
      </aside>
      <details className={styles.panel} open={!attempt}>
        <summary>موجز المشروع وقواعد الحساب</summary>
        <p>{projectTask.scenarioData.objective}</p>
        <p>
          الموعد: اليوم 30. الميزانية: 18000 USD.{" "}
          {projectTask.scenarioData.stakeholders}
        </p>
        <p>{projectTask.scenarioData.supplier}</p>
        <p>{projectTask.scenarioData.reference}</p>
        <p>{projectTask.scenarioData.calendar}</p>
        <p>{projectTask.scenarioData.costing}</p>
        <ul>
          {team.map((m) => (
            <li key={m.id}>
              {m.name}: {m.capacity} ساعات/يوم، {m.rate} USD/ساعة.
            </li>
          ))}
        </ul>
        <p>
          مخاطر محتملة للفحص: تأخر التكامل، غياب أعضاء، تأخر الموافقات، وعيوب
          التسجيل. أضف سجلًا من تحليلك؛ لا حل نموذجي جاهز.
        </p>
      </details>
      {storage !== "available" && (
        <p role="alert">
          {storage === "invalid"
            ? "المحاولة المحلية غير صالحة وبقيت دون حذف؛ البدء الجديد يتطلب موافقة ونسخة احتياطية."
            : "التخزين المحلي مرفوض أو ممتلئ؛ عمل الجلسة في الذاكرة وقد يضيع بإعادة التحميل. صدّر تقريرًا لحفظه."}
        </p>
      )}
      {!attempt || restart ? (
        <section className={styles.panel}>
          {(attempt || storage === "invalid") && (
            <label className={styles.check}>
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              أوافق على حفظ السابقة احتياطيًا وبدء خطة جديدة
            </label>
          )}
          <button className="button primary" type="button" onClick={start}>
            ابدأ تخطيط المشروع
          </button>
          {restart && (
            <button
              type="button"
              className="button"
              onClick={() => setRestart(false)}
            >
              العودة للمحاولة
            </button>
          )}
        </section>
      ) : (
        <>
          <ol className={styles.steps} aria-label="مراحل تخطيط المشروع">
            <li aria-current={!revised && !complete ? "step" : undefined}>
              1. الخطة الأولى
            </li>
            <li aria-current={revised ? "step" : undefined}>
              2. الأزمة والمراجعة
            </li>
            <li aria-current={complete ? "step" : undefined}>
              3. تقرير الأدلة
            </li>
          </ol>
          {complete || report ? (
            <>
              <ProjectReport attempt={attempt} />
              {!complete && (
                <button
                  type="button"
                  className="button"
                  onClick={() => setReport(false)}
                >
                  العودة للمخطط
                </button>
              )}
            </>
          ) : (
            <>
              {revised && (
                <aside className={styles.notice} aria-label="أزمة المشروع">
                  <h2>المستجد — المورد وقدرة الفريق</h2>
                  <p>{projectTask.unexpectedEvent.text}</p>
                  <details>
                    <summary>مراجعة الخطة الأولى المثبتة</summary>
                    <p>{attempt.artifacts[0].rationale}</p>
                    <ProjectSchedule
                      plan={readProject(attempt.artifacts[0].artifact)}
                      revised={false}
                    />
                  </details>
                </aside>
              )}
              <ProjectEditor
                artifact={attempt.draft}
                change={change}
                revised={revised}
              />
              <section id="project-calculation" aria-label="الفحوص والاعتماد">
                <ProjectSchedule
                  plan={readProject(attempt.draft)}
                  revised={revised}
                />
                <div className={styles.panel}>
                  <h2>5. الحساب والفحوص والاعتماد</h2>
                  <p>
                    البدايات مدخلة منك. الجدولة تحسب أقرب بداية وفق الاعتماديات
                    وتوفر المورد فقط؛ قد تظل تعارضات موارد تحتاج معالجتك. المعلم
                    يقع عند حد زمني ولا يشغل ساعات.
                  </p>
                  <div className={styles.actions}>
                    <button
                      type="button"
                      className="button"
                      onClick={() => {
                        try {
                          change(scheduleProject(attempt.draft, revised));
                        } catch (e) {
                          setError(
                            e instanceof Error ? e.message : "تعذرت الجدولة.",
                          );
                        }
                      }}
                    >
                      جدولة حسب الاعتماديات
                    </button>
                    <button
                      type="button"
                      className="button"
                      onClick={() => {
                        setChecked({
                          artifact: structuredClone(attempt.draft),
                          at: new Date().toISOString(),
                        });
                        setError("");
                      }}
                    >
                      افحص خطة المشروع
                    </button>
                  </div>
                  {fresh ? (
                    <ul>
                      {checkProject(
                        checked!.artifact,
                        revised,
                        attempt.artifacts[0]?.artifact,
                      ).map((c) => (
                        <li key={c.id}>
                          {c.passed ? "اجتاز" : "لم يجتز"} — {c.label}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>لم تُفحص النسخة الحالية أو تغيرت بعد الفحص.</p>
                  )}
                  <button
                    type="button"
                    className="button primary"
                    disabled={!fresh}
                    onClick={submit}
                  >
                    {revised
                      ? "اعتمد الخطة المعدلة واعرض التقرير"
                      : "ثبّت الخطة الأولى واكشف الأزمة"}
                  </button>
                </div>
              </section>
              <button
                type="button"
                className="button"
                onClick={() => setReport(true)}
              >
                عرض تقرير المشروع الحالي
              </button>
            </>
          )}
          <button
            type="button"
            className="button"
            onClick={() => {
              setRestart(true);
              setConsent(false);
            }}
          >
            بدء محاولة مشروع جديدة
          </button>
        </>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </main>
  );
}
