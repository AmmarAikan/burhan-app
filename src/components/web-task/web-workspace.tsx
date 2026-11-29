"use client";
import { AccountSaveLink } from "@/components/account/save-link";
import Link from "next/link";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import {
  createAssessment,
  sourceSchema,
  submitArtifact,
  type Artifact,
  type ObjectiveCheck,
} from "@/lib/assessment/attempt";
import {
  buildPreview,
  previewSandbox,
  runWebChecks,
} from "@/lib/web-task/preview";
import { saveWebAttempt, useWebAttempt } from "@/lib/web-task/store";
import { starterArtifact, webTask } from "@/lib/web-task/task";
import { WebReport } from "./web-report";
import styles from "./workspace.module.css";

function Preview({ artifact }: { artifact: Artifact }) {
  const deferred = useDeferredValue(artifact);
  const compiled = useMemo(() => buildPreview(deferred), [deferred]);
  const [mobile, setMobile] = useState(true);
  return (
    <section className={styles.preview} aria-labelledby="preview-title">
      <div className={styles.panelHeading}>
        <h2 id="preview-title">المعاينة الحية</h2>
        <span>HTML/CSS</span>
      </div>
      <div className={styles.toolbar}>
        <button
          type="button"
          aria-pressed={mobile}
          onClick={() => setMobile(true)}
        >
          عرض الجوال
        </button>
        <button
          type="button"
          aria-pressed={!mobile}
          onClick={() => setMobile(false)}
        >
          العرض المتاح
        </button>
      </div>
      <p className={styles.note}>
        JavaScript وإرسال النموذج والموارد الخارجية معطّلة. الفحوص تشغّل تحقق HTML
        الأصلي والتخطيط عند 360 و960 بكسل.
      </p>
      {compiled.warnings.length > 0 && (
        <div role="status" className={styles.warning}>
          <strong>عناصر خارج النطاق حُذفت من المعاينة:</strong>
          <ul>
            {compiled.warnings.slice(0, 6).map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      )}
      <div className={styles.previewCanvas}>
        <iframe
          title="معاينة نموذج التسجيل"
          sandbox={previewSandbox}
          referrerPolicy="no-referrer"
          srcDoc={compiled.srcDoc}
          className={styles.frame}
          style={{ width: mobile ? 360 : "100%" }}
        />
      </div>
    </section>
  );
}

type CheckRun = {
  attemptId: string;
  stage: number;
  artifact: Artifact;
  checks: ObjectiveCheck[];
  checkedAt: string;
};
export function WebWorkspace() {
  const { attempt, storage } = useWebAttempt();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [result, setResult] = useState<CheckRun | null>(null);
  const [showReport, setShowReport] = useState(false),
    [restart, setRestart] = useState(false);
  const active = useRef(false);
  const revised = attempt?.artifacts.length === 1;
  const complete = attempt?.artifacts.length === 2;
  const currentResults = Boolean(
    attempt &&
    result &&
    result.attemptId === attempt.id &&
    result.stage === attempt.artifacts.length &&
    JSON.stringify(result.artifact) === JSON.stringify(attempt.draft),
  );

  function start() {
    saveWebAttempt(() =>
      createAssessment(
        webTask,
        starterArtifact,
        crypto.randomUUID(),
        new Date().toISOString(),
      ),
    );
    setResult(null);
    setShowReport(false);
    setRestart(false);
    setError("");
  }
  function edit(file: string, value: string) {
    if (!sourceSchema.safeParse(value).success) {
      setError("لكل ملف حد 10000 حرف و300 سطر. لم يُحفظ الإدخال المتجاوز.");
      return;
    }
    setError("");
    saveWebAttempt((current) => {
      if (
        !current ||
        current.id !== attempt?.id ||
        current.artifacts.length === 2
      )
        throw new Error("المحاولة غير قابلة للتعديل.");
      return {
        ...current,
        draft: {
          ...current.draft,
          files: { ...current.draft.files, [file]: value },
        },
      };
    });
  }
  async function check() {
    if (!attempt || active.current) return;
    active.current = true;
    setBusy(true);
    setError("");
    setResult(null);
    const artifact = structuredClone(attempt.draft);
    try {
      const checks = await runWebChecks(artifact, revised);
      setResult({
        attemptId: attempt.id,
        stage: attempt.artifacts.length,
        artifact,
        checks,
        checkedAt: new Date().toISOString(),
      });
    } catch {
      setError(
        "تعذّر تشغيل الفحوص في هذا المتصفح. لم تُسجّل نتيجة نجاح؛ أعد المحاولة أو استخدم متصفحًا حديثًا.",
      );
    } finally {
      active.current = false;
      setBusy(false);
    }
  }
  function submit() {
    if (!attempt || !result || !currentResults || active.current) return;
    if (attempt.rationale.trim().length < 20) {
      setError("اكتب تبريرًا من 20 حرفًا على الأقل قبل تثبيت النسخة.");
      return;
    }
    try {
      saveWebAttempt((current) => {
        if (!current || current.id !== attempt.id)
          throw new Error("المحاولة تغيرت.");
        return submitArtifact(
          current,
          webTask,
          result.checks,
          result.artifact,
          result.checkedAt,
          new Date().toISOString(),
        );
      });
      setResult(null);
      setError("");
      if (revised) setShowReport(true);
    } catch {
      setError(
        "تغيرت النسخة منذ الفحص أو لم تكتمل البيانات. شغّل الفحوص مجددًا.",
      );
    }
  }

  return (
    <main id="main" className={`page-width ${styles.page}`}>
      <AccountSaveLink kind="web" />
      <Link href="/tracks/web-development" className={styles.back}>
        العودة إلى مسار تطوير الويب
      </Link>
      <header className={styles.header}>
        <p>تطوير الويب · مبتدئ · الإصدار {webTask.taskVersion}</p>
        <h1>{webTask.title}</h1>
        <p>
          ملتقى رواق يحتاج نموذجًا واضحًا للتسجيل. أصلح الواجهة، ثم عدّلها عند تغيّر
          المتطلبات.
        </p>
      </header>
      {storage === "unavailable" && (
        <p role="alert" className={styles.warning}>
          التخزين المحلي غير متاح أو ممتلئ. يمكنك العمل في هذه الجلسة، لكن الحفظ
          بعد إغلاق الصفحة غير مضمون.
        </p>
      )}
      {storage === "invalid" && (
        <p role="alert" className={styles.warning}>
          بيانات هذه المهمة المحفوظة غير صالحة أو من إصدار غير مدعوم. لم تُستبدل
          تلقائيًا؛ بدء محاولة جديدة سيستبدل بيانات هذه المهمة فقط.
        </p>
      )}
      <p className={styles.notice}>
        محاولة غير مراقبة، دون تسجيل دخول. الحفظ محلي وقابل للتعديل، ولا يثبت
        الهوية أو الاستقلال عن المساعدة الخارجية. المراجعة المهنية بشرية.
      </p>
      {!attempt ? (
        <section className={styles.panel} aria-labelledby="brief-title">
          <h2 id="brief-title">متطلبات المهمة</h2>
          <ul>
            {webTask.requirements.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <h3>نطاق العمل</h3>
          <ul>
            {webTask.constraints.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <button className="button primary" type="button" onClick={start}>
            {storage === "invalid"
              ? "بدء محاولة جديدة واستبدال البيانات غير الصالحة"
              : "ابدأ المهمة العملية"}
          </button>
        </section>
      ) : (
        <>
          <ol className={styles.steps} aria-label="مراحل المهمة">
            <li aria-current={!revised && !complete ? "step" : undefined}>
              1. النسخة الأولى
            </li>
            <li aria-current={revised ? "step" : undefined}>
              2. المستجد والتعديل
            </li>
            <li aria-current={complete ? "step" : undefined}>
              3. تقرير الأدلة
            </li>
          </ol>
          {attempt.artifacts.length > 0 && (
            <section aria-label="مستجد المهمة" className={styles.event}>
              <h2>مستجد المهمة</h2>
              <p>{webTask.unexpectedEvent.text}</p>
              <ul>
                {webTask.unexpectedEvent.requirements.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p>
                النسخة الأولى مثبتة ضمن هذه المحاولة. تعديلاتك التالية تُحفظ في
                نسخة منفصلة.
              </p>
            </section>
          )}
          {!complete && !showReport && (
            <>
              <details className={styles.panel}>
                <summary>المتطلبات ونطاق HTML/CSS المدعوم</summary>
                <ul>
                  {webTask.requirements.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <ul>
                  {webTask.constraints.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <p>
                  العناصر المدعومة: form، label، input، button، عناوين وفقرات
                  وحاويات نصية. CSS: ألوان وأبعاد ومسافات وحدود وخطوط وFlex
                  وGrid وشرط @media بعرض أدنى أو أقصى بالبكسل. لا صور أو خطوط
                  خارجية أو أنماط مضمنة داخل HTML.
                </p>
              </details>
              <div className={styles.workGrid}>
                <section
                  className={styles.editor}
                  aria-labelledby="editor-title"
                >
                  <div className={styles.panelHeading}>
                    <h2 id="editor-title">محرر الكود</h2>
                    <span>{revised ? "النسخة المعدّلة" : "النسخة الأولى"}</span>
                  </div>
                  {(["html", "css"] as const).map((file) => (
                    <div className={styles.codeField} key={file}>
                      <label htmlFor={`source-${file}`}>
                        {file.toUpperCase()}
                      </label>
                      <textarea
                        id={`source-${file}`}
                        dir="ltr"
                        spellCheck={false}
                        maxLength={10_000}
                        rows={file === "html" ? 14 : 12}
                        value={attempt.draft.files[file]}
                        disabled={busy}
                        onChange={(e) => edit(file, e.target.value)}
                      />
                    </div>
                  ))}
                </section>
                <Preview artifact={attempt.draft} />
              </div>
              <section className={styles.panel} aria-labelledby="checks-title">
                <h2 id="checks-title">فحوص النسخة الحالية</h2>
                <p className={styles.note}>
                  تُفحص البنية والتحقق الأصلي والتخطيط الحقيقي. اجتياز هذه الشروط
                  المحدودة لا يثبت جودة التصميم كاملة؛ يمكن تثبيت نسخة لم تجتز
                  مع توثيق النتيجة.
                </p>
                <button
                  type="button"
                  className="button"
                  onClick={() => void check()}
                  disabled={busy}
                >
                  {busy ? "الفحوص جارية…" : "شغّل الفحوص الموضوعية"}
                </button>
                {currentResults && result ? (
                  <div role="status">
                    <p>
                      {result.checks.filter((c) => c.passed).length} من{" "}
                      {result.checks.length} فحوص ناجحة
                    </p>
                    <ul className={styles.checks}>
                      {result.checks.map((c) => (
                        <li key={c.id} data-testid={`check-${c.id}`}>
                          <strong
                            className={c.passed ? styles.pass : styles.fail}
                          >
                            {c.passed ? "اجتاز" : "لم يجتز"}
                          </strong>
                          <span>
                            {c.label}
                            <small>{c.detail}</small>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p role="status">
                    لم تُفحص هذه النسخة بعد. أي تغيير في الكود يتطلب إعادة الفحص
                    قبل التثبيت.
                  </p>
                )}
                <label className={styles.rationale} htmlFor="web-rationale">
                  {revised ? "تبرير التعديل" : "تبرير الإصلاح"}
                </label>
                <textarea
                  id="web-rationale"
                  rows={3}
                  maxLength={1200}
                  value={attempt.rationale}
                  disabled={busy}
                  onChange={(e) =>
                    saveWebAttempt((current) => ({
                      ...current!,
                      rationale: e.target.value,
                    }))
                  }
                />
                {error && (
                  <p role="alert" className={styles.error}>
                    {error}
                  </p>
                )}
                <div className={styles.actions}>
                  <button
                    type="button"
                    className="button primary"
                    disabled={busy || !currentResults}
                    onClick={submit}
                  >
                    {revised
                      ? "ثبّت النسخة المعدّلة واعرض التقرير"
                      : "ثبّت النسخة الأولى وأظهر المستجد"}
                  </button>
                  {attempt.artifacts.length > 0 && (
                    <button
                      type="button"
                      className="button"
                      onClick={() => setShowReport(true)}
                    >
                      عرض تقرير الأدلة الحالي
                    </button>
                  )}
                </div>
              </section>
            </>
          )}
          {(showReport || complete) && (
            <>
              <WebReport attempt={attempt} />
              {!complete && (
                <button
                  type="button"
                  className="button"
                  onClick={() => setShowReport(false)}
                >
                  العودة إلى التعديل
                </button>
              )}
            </>
          )}
          {complete && (
            <div className={styles.panel}>
              {restart ? (
                <>
                  <p>
                    ستُستبدل محاولة هذه المهمة على هذا المتصفح. نزّل التقرير قبل
                    المتابعة إذا أردت الاحتفاظ به.
                  </p>
                  <div className={styles.actions}>
                    <button
                      type="button"
                      className="button"
                      onClick={() => setRestart(false)}
                    >
                      إلغاء
                    </button>
                    <button
                      type="button"
                      className="button primary"
                      onClick={start}
                    >
                      تأكيد بدء محاولة جديدة
                    </button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  className="button"
                  onClick={() => setRestart(true)}
                >
                  بدء محاولة جديدة
                </button>
              )}
            </div>
          )}
        </>
      )}
    </main>
  );
}
