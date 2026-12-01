"use client";
import Link from "next/link";
import { useState } from "react";
import { AccountSaveLink } from "../account/save-link";
import {
  createFour,
  lockReading,
  lockWriting,
  writingChecks,
  finishFour,
  attachSpeaking,
  fourAttemptSchema,
  fourStorageKey,
  fourTask,
  phases,
  readingQuestions,
  listeningQuestions,
  type FourAttempt,
  type RecordingMetadata,
} from "@/lib/english-four/task";
import { saveFourAttempt, useFourAttempt } from "@/lib/english-four/store";
import type { Artifact } from "@/lib/assessment/attempt";
import { FourEmailEditor } from "./email-editor";
import { FourReport } from "./report";
import { RecordingPanel } from "./recording";
import { AudioBlobPlayer } from "./audio-player";
import styles from "./four.module.css";

export function FourWorkspace() {
  const { attempt, storage } = useFourAttempt();
  const [error, setError] = useState(""),
    [consent, setConsent] = useState(false),
    [restart, setRestart] = useState(false),
    [report, setReport] = useState(false);
  const [run, setRun] = useState<{
    draft: Artifact;
    rationale: string;
    at: string;
  } | null>(null);
  function update(fn: (a: FourAttempt) => FourAttempt) {
    try {
      saveFourAttempt((a) => {
        if (!a || a.id !== attempt?.id || a.phase !== attempt.phase)
          throw new Error("تغيرت المحاولة في تبويب آخر؛ أعد تحميل الصفحة.");
        return fourAttemptSchema.parse(fn(a));
      });
      setError("");
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر حفظ التعديل.");
      return false;
    }
  }
  function start() {
    try {
      if ((attempt || storage === "invalid") && !consent)
        throw new Error(
          "وافق على بدء نسخة جديدة أولًا؛ النسخة الحالية ستُنسخ احتياطيًا.",
        );
      let raw: string | null = null;
      try {
        raw = localStorage.getItem(fourStorageKey);
      } catch {
        /* memory-only mode remains usable */
      }
      if (raw !== null)
        localStorage.setItem(
          "burhan:restore-backup:english-four-skills:" + crypto.randomUUID(),
          raw,
        );
      saveFourAttempt(() =>
        createFour(crypto.randomUUID(), new Date().toISOString()),
      );
      setError("");
      setConsent(false);
      setRestart(false);
      setReport(false);
      setRun(null);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "تعذر بدء نسخة جديدة دون فقد السابقة.",
      );
    }
  }
  const phase = attempt?.phase,
    writing = phase === "initial-writing" || phase === "revised-writing";
  const fresh =
    !!attempt &&
    !!run &&
    JSON.stringify(run.draft) === JSON.stringify(attempt.writing.draft) &&
    run.rationale === attempt.writing.rationale;
  const recordingSaved = (m: RecordingMetadata) => {
    if (!update((a) => attachSpeaking(a, m)))
      throw new Error(
        "حُفظ الملف محليًا لكن تعذر ربطه بالمحاولة؛ أعد المحاولة دون فقد المراحل السابقة.",
      );
  };
  return (
    <main id="main" className={"page-width " + styles.page}>
      <AccountSaveLink kind="english-four-skills" />
      <Link href="/tracks/english">مسار الإنجليزية المهنية</Link>
      <header className={styles.hero}>
        <p>الإنجليزية المهنية · مبتدئ · الإصدار 2</p>
        <h1>Professional English Assessment 2.0</h1>
        <p>حالة واحدة، أربع مهارات، وأدلة قابلة للمراجعة.</p>
      </header>
      <p className={styles.notice}>
        بيانات اصطناعية. النتائج منفصلة ولا تعني مستوى لغويًا معتمدًا. لا تُرسل
        إجاباتك إلى AI. الصوت الشخصي محلي فقط؛ الحفظ السحابي اختياري للنص
        والبيانات الوصفية.
      </p>
      <p>
        <Link href="/tracks/english/tasks/customer-email" prefetch={false}>
          فتح مهمة البريد القديمة ومحاولاتها — الإصدار الأول
        </Link>
      </p>
      {storage !== "available" && (
        <p role="alert" className={styles.error}>
          {storage === "invalid"
            ? "بيانات الاختبار غير صالحة أو غير مدعومة. لم تُمسح؛ بدء نسخة جديدة يحتاج موافقتك ونسخ السابقة احتياطيًا."
            : "التخزين النصي المحلي ممتلئ أو مرفوض. عمل هذه الجلسة متاح، لكن الاستعادة بعد إغلاق الصفحة غير مضمونة؛ صدّر التقرير."}
        </p>
      )}
      {(!attempt || restart) && (
        <section className={styles.panel}>
          <h2>Reading → Writing → Listening → Revised Writing → Speaking</h2>
          <p>
            اقرأ حالة عميل، وثبّت بريدك الأول، ثم استمع للمستجد وعدّل ردك. ارفع
            تسجيلًا إنجليزيًا من 30–60 ثانية لمراجعة بشرية لاحقة. لا تتغير
            الإجابات والرسائل المثبتة أثناء التقدم.
          </p>
          {(attempt || storage === "invalid") && (
            <label className={styles.check}>
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              أوافق على بدء نسخة جديدة مع حفظ السابقة احتياطيًا دون حذف المحاولات
              القديمة
            </label>
          )}
          <button className="button primary" onClick={start}>
            ابدأ اختبار المهارات الأربع
          </button>
          {restart && (
            <button className="button" onClick={() => setRestart(false)}>
              العودة إلى المحاولة
            </button>
          )}
        </section>
      )}
      {attempt && !restart && (
        <>
          <ol className={styles.steps} aria-label="مراحل التقييم">
            {[
              "Reading",
              "Initial Writing",
              "Listening",
              "Revised Writing",
              "Speaking",
              "Evidence Report",
            ].map((label, i) => (
              <li
                key={label}
                aria-current={phases[i] === phase ? "step" : undefined}
              >
                {i + 1}. {label}
              </li>
            ))}
          </ol>
          {report || phase === "report" ? (
            <>
              <FourReport
                attempt={attempt}
                onRecordingSaved={
                  phase === "report" ? recordingSaved : undefined
                }
              />
              {phase !== "report" && (
                <button
                  className="button primary"
                  onClick={() => setReport(false)}
                >
                  العودة إلى المرحلة الحالية
                </button>
              )}
            </>
          ) : (
            <>
              <section className={styles.panel} aria-label="Customer case">
                <h2>Riwaq Home — Fictional Customer Service Company</h2>
                <blockquote lang="en" dir="ltr">
                  {fourTask.scenarioData.originalEmail}
                </blockquote>
                <p lang="en" dir="ltr">
                  {fourTask.scenarioData.orderStatus}
                </p>
                <h3>السياسة الأولية</h3>
                <p lang="en" dir="ltr">
                  {fourTask.scenarioData.policy}
                </p>
              </section>
              {attempt.reading && (
                <details className={styles.panel}>
                  <summary>
                    إجابات Reading المثبتة — {attempt.reading.result.correct} /
                    3
                  </summary>
                  <dl>
                    {Object.entries(attempt.reading.answers).map(([k, v]) => (
                      <div key={k}>
                        <dt>{k}</dt>
                        <dd lang="en" dir="ltr">
                          {v}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <p>هذه إجابات مثبتة؛ لا تعدّلها المراحل اللاحقة.</p>
                </details>
              )}
              {attempt.writing.artifacts[0] && (
                <details className={styles.panel}>
                  <summary>البريد الأول المثبت — للقراءة فقط</summary>
                  {Object.entries(
                    attempt.writing.artifacts[0].artifact.files,
                  ).map(([k, v]) => (
                    <div key={k}>
                      <strong>{k}</strong>
                      <p className={styles.mail} lang="en" dir="ltr">
                        {v}
                      </p>
                    </div>
                  ))}
                </details>
              )}
              {phase === "reading" && (
                <section
                  className={styles.panel}
                  aria-label="Reading questions"
                >
                  <h2>Reading Comprehension</h2>
                  {readingQuestions.map((q) => (
                    <label className={styles.field} key={q.id}>
                      <strong lang="en">{q.label}</strong>
                      <select
                        aria-label={q.label}
                        value={attempt.readingDraft[q.id]}
                        onChange={(e) =>
                          update((a) => ({
                            ...a,
                            readingDraft: {
                              ...a.readingDraft,
                              [q.id]: e.target.value,
                            },
                          }))
                        }
                      >
                        <option value="">Choose an answer</option>
                        {q.options.map((o) => (
                          <option key={o}>{o}</option>
                        ))}
                      </select>
                    </label>
                  ))}
                  <button
                    className="button primary"
                    onClick={() =>
                      update((a) => lockReading(a, new Date().toISOString()))
                    }
                  >
                    اعتمد إجابات القراءة
                  </button>
                </section>
              )}
              {writing && (
                <>
                  {attempt.listening && (
                    <section
                      className={styles.panel}
                      aria-label="Listening feedback"
                    >
                      <h2>
                        Listening — {attempt.listening.result.correct} / 3
                      </h2>
                      <p>
                        ثُبتت الإجابات. استخدم المعلومات الصحيحة التالية في بريدك
                        المعدل.
                      </p>
                      <p lang="en" dir="ltr">
                        {attempt.listening.update.transcript}
                      </p>
                      <p>
                        لا ضمان لوصول الشحنة؛ اسأل العميل عن الخيار المناسب له.
                      </p>
                    </section>
                  )}
                  <FourEmailEditor
                    artifact={attempt.writing.draft}
                    rationale={attempt.writing.rationale}
                    revisedDate={
                      phase === "revised-writing"
                        ? attempt.listening!.update.estimatedDate
                        : undefined
                    }
                    edit={(field, value) =>
                      update((a) => ({
                        ...a,
                        writing: {
                          ...a.writing,
                          draft: {
                            ...a.writing.draft,
                            files: { ...a.writing.draft.files, [field]: value },
                          },
                        },
                      }))
                    }
                    explain={(value) =>
                      update((a) => ({
                        ...a,
                        writing: { ...a.writing, rationale: value },
                      }))
                    }
                  />
                  <section className={styles.panel} aria-label="Writing checks">
                    <h3>الفحوص البنيوية</h3>
                    <button
                      className="button"
                      onClick={() => {
                        setRun({
                          draft: structuredClone(attempt.writing.draft),
                          rationale: attempt.writing.rationale,
                          at: new Date().toISOString(),
                        });
                        setError("");
                      }}
                    >
                      افحص البريد
                    </button>
                    {fresh ? (
                      <ul>
                        {writingChecks(attempt).map((c) => (
                          <li data-testid={"four-check-" + c.id} key={c.id}>
                            {c.passed ? "اجتاز" : "لم يجتز"} — {c.label}
                            <small>{c.detail}</small>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p role="status">
                        لم تُفحص النسخة الحالية أو تغيرت؛ أعد الفحص قبل الاعتماد.
                      </p>
                    )}
                    <button
                      className="button primary"
                      disabled={!fresh}
                      onClick={() => {
                        if (run)
                          update((a) =>
                            lockWriting(
                              a,
                              run.draft,
                              run.at,
                              new Date().toISOString(),
                            ),
                          );
                      }}
                    >
                      {phase === "initial-writing"
                        ? "ثبّت البريد الأول وافتح الاستماع"
                        : "ثبّت البريد المعدل وافتح Speaking"}
                    </button>
                  </section>
                </>
              )}
              {phase === "listening" && (
                <ListeningStage
                  key={attempt.id}
                  attempt={attempt}
                  update={update}
                />
              )}
              {phase === "speaking" && (
                <>
                  <section className={styles.panel}>
                    <h2>Speaking Assessment</h2>
                    <p lang="en" dir="ltr">
                      Record a 30–60 second response in English as if you were
                      speaking directly to Alex Morgan. Explain the updated
                      estimated delivery date, offer both available options, and
                      ask which option Alex prefers.
                    </p>
                    <p>
                      راجع معلومات Listening والبريدين في التقرير الحالي عند
                      الحاجة.
                    </p>
                  </section>
                  <RecordingPanel
                    attemptId={attempt.id}
                    metadata={attempt.speaking}
                    onSaved={recordingSaved}
                  />
                  <button
                    className="button primary"
                    disabled={!attempt.speaking}
                    onClick={() => update(finishFour)}
                  >
                    اعتمد الأدلة واعرض التقرير
                  </button>
                </>
              )}
              <button className="button" onClick={() => setReport(true)}>
                عرض تقرير الأدلة الحالي
              </button>
            </>
          )}
          <button
            className="button"
            onClick={() => {
              setRestart(true);
              setConsent(false);
            }}
          >
            بدء نسخة جديدة من الاختبار
          </button>
        </>
      )}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </main>
  );
}
function ListeningStage({
  attempt,
  update,
}: {
  attempt: FourAttempt;
  update: (fn: (a: FourAttempt) => FourAttempt) => void;
}) {
  const [audio, setAudio] = useState<Blob | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function request(intent: "audio" | "submit") {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/english-four-skills/listening", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intent, attempt }),
        cache: "no-store",
      });
      if (!response.ok)
        throw new Error(
          "تعذر تحميل الاستماع أو قبول الإجابات؛ أكمل الأسئلة ثم أعد المحاولة. البريد الأول باقٍ.",
        );
      if (intent === "audio") {
        if (!response.headers.get("content-type")?.startsWith("audio/mpeg"))
          throw new Error("ملف الاستماع غير متاح.");
        setAudio(await response.blob());
      } else {
        const data = await response.json();
        const next = fourAttemptSchema.parse(data.attempt);
        update((a) => {
          if (
            a.id !== next.id ||
            JSON.stringify(a.writing.artifacts) !==
              JSON.stringify(next.writing.artifacts) ||
            JSON.stringify(a.reading) !== JSON.stringify(next.reading)
          )
            throw new Error("استجابة لا تطابق المحاولة.");
          return next;
        });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر الاتصال؛ أعد المحاولة.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={styles.panel} aria-label="Listening questions">
      <h2>Listening Comprehension</h2>
      <p>
        استمع إلى تحديث الطلب ثم أجب. الصوت مولّد محليًا بواسطة TTS؛ ليس تسجيلًا
        بشريًا. يظهر النص بعد تثبيت الإجابات فقط.
      </p>
      <button
        className="button"
        disabled={busy}
        onClick={() => void request("audio")}
      >
        {audio ? "إعادة تحميل مقطع الاستماع" : "تحميل مقطع الاستماع"}
      </button>
      {audio && <AudioBlobPlayer blob={audio} label="Listening update audio" />}
      {listeningQuestions.map((q) => (
        <label key={q.id} className={styles.field}>
          <strong lang="en">{q.label}</strong>
          <select
            aria-label={q.label}
            value={attempt.listeningDraft[q.id]}
            disabled={busy}
            onChange={(e) =>
              update((a) => ({
                ...a,
                listeningDraft: { ...a.listeningDraft, [q.id]: e.target.value },
              }))
            }
          >
            <option value="">Choose an answer</option>
            {q.options.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
      ))}
      <button
        className="button primary"
        disabled={busy || !audio}
        onClick={() => void request("submit")}
      >
        اعتمد إجابات الاستماع واكشف النص
      </button>
      {busy && <p role="status">جارٍ الاتصال…</p>}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <p>
        المحاولة غير مراقبة: يستطيع المتمكن تقنيًا تحليل الصوت أو اصطناع سجل
        المراحل المحلي. لا نثبت أنه استمع دون مساعدة أو أن الإجابات أصلية.
      </p>
    </section>
  );
}
