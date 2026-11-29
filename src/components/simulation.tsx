"use client";
import { AccountSaveLink } from "@/components/account/save-link";
import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CircleDashed,
  LoaderCircle,
  RotateCcw,
  ShieldCheck,
  TrendingDown,
} from "lucide-react";
import { SCENARIO } from "@/lib/scenario";
import {
  buildInterviewContext,
  fallbackQuestion,
  interviewQuestionSchema,
  validateModelQuestion,
} from "@/lib/interview";
import { createSession, steps } from "@/lib/session";
import { updateSession, useSession } from "@/lib/session-store";
import {
  explanationSchema,
  type Decision,
  type InterviewInput,
} from "@/lib/validation";
import { BudgetForm } from "./budget-form";
import { ScenarioTable } from "./scenario-table";
import { EvidenceReport } from "./evidence-report";

const stepLabels = [
  "المهمة والبيانات",
  "القرار الأول",
  "المستجد والتعديل",
  "سؤال المتابعة",
  "تقرير الأدلة",
];

export function Simulation() {
  const { session, storageAvailable, recoveryWarning } = useSession();
  const [loading, setLoading] = useState(false);
  const [answerError, setAnswerError] = useState("");
  const inFlight = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const stepIndex = steps.indexOf(session.step);

  function focusStep() {
    requestAnimationFrame(() => {
      headingRef.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    });
  }

  function saveFirst(decision: Decision) {
    updateSession((current) => ({
      ...current,
      first: decision,
      second: null,
      question: null,
      answer: "",
      completedAt: null,
      step: "revised",
      drafts: {
        ...current.drafts,
        revised: {
          search: String(decision.allocation.search),
          social: String(decision.allocation.social),
          email: String(decision.allocation.email),
          rationale: "",
        },
      },
    }));
    focusStep();
  }

  async function requestQuestion(input: InterviewInput) {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15_000);
    try {
      const response = await fetch("/api/interview-question", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("Question unavailable");
      const question = interviewQuestionSchema.parse(await response.json());
      const { question: text, evidence_ids, question_type } = question;
      validateModelQuestion(
        { question: text, evidence_ids, question_type },
        input,
      );
      updateSession((current) =>
        current.step === "interview" &&
        JSON.stringify({ first: current.first, second: current.second }) ===
          JSON.stringify(input)
          ? { ...current, question }
          : current,
      );
    } catch {
      updateSession((current) =>
        current.step === "interview" &&
        JSON.stringify({ first: current.first, second: current.second }) ===
          JSON.stringify(input)
          ? {
              ...current,
              question: fallbackQuestion(input, "client_connection"),
            }
          : current,
      );
    } finally {
      clearTimeout(timeout);
      inFlight.current = false;
      setLoading(false);
    }
  }

  function saveSecond(decision: Decision) {
    if (!session.first) return;
    const input = { first: session.first, second: decision };
    updateSession((current) => ({
      ...current,
      second: decision,
      question: null,
      answer: "",
      completedAt: null,
      step: "interview",
    }));
    focusStep();
    void requestQuestion(input);
  }

  function finish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = explanationSchema.safeParse(session.answer);
    if (!result.success) {
      setAnswerError(result.error.issues[0].message);
      document.getElementById("followup-answer")?.focus();
      return;
    }
    updateSession((current) => ({
      ...current,
      answer: result.data,
      step: "report",
      completedAt: new Date().toISOString(),
    }));
    focusStep();
  }

  function reset() {
    if (
      window.confirm(
        "بدء محاكاة جديدة يمسح القرارات المحفوظة في هذا المتصفح. هل تريد المتابعة؟",
      )
    ) {
      updateSession(() => createSession());
      setAnswerError("");
      focusStep();
    }
  }

  const titles = [
    "لديك ميزانية. ولدينا مهمة.",
    "كيف ستوزّع الميزانية؟",
    "تغيّرت الظروف. ما قرارك الآن؟",
    "لنذهب أعمق في قرارك.",
    "تقرير أدلتك",
  ];
  if (
    session.step === "report" &&
    session.first &&
    session.second &&
    session.question &&
    session.completedAt
  )
    return (
      <main id="main" className="page-width report-page">
        <AccountSaveLink kind="marketing-classic" />
        <div className="report-toolbar">
          <Link href="/" className="text-link">
            <ArrowRight size={16} aria-hidden />
            الرئيسية
          </Link>
          <button className="button subtle" onClick={reset}>
            <RotateCcw size={16} aria-hidden />
            محاكاة جديدة
          </button>
        </div>
        <EvidenceReport
          report={{
            first: session.first,
            second: session.second,
            question: session.question,
            answer: session.answer,
            completedAt: session.completedAt,
          }}
        />
      </main>
    );

  return (
    <main id="main" className="page-width workspace">
      <AccountSaveLink kind="marketing-classic" />
      <div className="workspace-topline">
        <Link href="/" className="text-link">
          <ArrowRight size={16} aria-hidden />
          الرئيسية
        </Link>
        <span>محاكاة أخصائي تسويق رقمي</span>
      </div>
      {!storageAvailable ? (
        <div className="notice amber" role="status">
          التخزين المحلي غير متاح. يمكنك إكمال التجربة، لكن إعادة تحميل الصفحة
          قد تفقد تقدمك.
        </div>
      ) : null}
      {recoveryWarning ? (
        <div className="notice amber" role="status">
          تعذر استعادة سجل محلي صالح. ابدأ محاكاة جديدة؛ لم نستخدم البيانات
          التالفة.
        </div>
      ) : null}
      <div className="workspace-grid">
        <aside className="step-sidebar" aria-label="تقدم المحاكاة">
          <div className="sidebar-heading">
            <span className="section-number">رِواق للتجارة</span>
            <h2>
              من القرار
              <br />
              إلى الدليل.
            </h2>
            <p>حالة عمل اصطناعية</p>
          </div>
          <ol className="step-list">
            {stepLabels.map((label, index) => (
              <li
                key={label}
                className={
                  index === stepIndex
                    ? "active"
                    : index < stepIndex
                      ? "done"
                      : ""
                }
                aria-current={index === stepIndex ? "step" : undefined}
              >
                <span className="step-circle">
                  {index < stepIndex ? (
                    <Check size={15} aria-hidden />
                  ) : (
                    String(index + 1).padStart(2, "0")
                  )}
                </span>
                <span>{label}</span>
              </li>
            ))}
          </ol>
          <div className="sidebar-note">
            <ShieldCheck size={19} aria-hidden />
            <p>
              الفحص الآلي للقيود فقط.
              <br />
              التقدير المهني للمراجع البشري.
            </p>
          </div>
          <p className="save-status">
            {storageAvailable
              ? "يُحفظ تقدمك في هذا المتصفح فقط."
              : "الحفظ المحلي غير متاح."}
          </p>
          {session.step !== "brief" ? (
            <button onClick={reset} className="button subtle reset-button">
              <RotateCcw size={14} aria-hidden />
              بدء محاكاة جديدة
            </button>
          ) : null}
        </aside>
        <div className="task-content">
          <header className="task-heading">
            <p className="section-number">
              الخطوة {String(stepIndex + 1).padStart(2, "0")} من 05
            </p>
            <h1 ref={headingRef} tabIndex={-1}>
              {titles[stepIndex]}
            </h1>
            <p>
              {session.step === "brief"
                ? "اقرأ سياق العمل والقيود قبل أن تتخذ قرارك الأول."
                : session.step === "initial"
                  ? "وزّع 1000 دولار بالكامل، ثم وضّح المنطق وراء اختيارك."
                  : session.step === "revised"
                    ? "قرارك الأول محفوظ. عدّل الخطة بما يتوافق مع المعطيات الجديدة."
                    : "سؤال واحد يستوضح منطق التغيير في خطتك."}
            </p>
          </header>
          {session.step === "brief" ? (
            <div className="surface brief-surface">
              <div className="brief-context">
                <div className="icon-tile">
                  <TrendingDown size={24} aria-hidden />
                </div>
                <div>
                  <h2>أنت أخصائي تسويق رقمي لدى رِواق.</h2>
                  <p>
                    تستعد شركة التجارة الإلكترونية الافتراضية لإطلاق حملة جديدة.
                    أمامك نتائج حملة سابقة وثلاث قنوات متاحة؛ هدفك إعداد خطة
                    إنفاق مبررة ضمن القيود.
                  </p>
                </div>
              </div>
              <ScenarioTable />
              <p className="footnote">
                بيانات تاريخية اصطناعية؛ تكلفة الشراء السابقة لا تضمن النتيجة
                المستقبلية.
              </p>
              <section className="brief-rules">
                <h3>ما الذي ستعمل ضمنه؟</h3>
                <ul>
                  <li>
                    <CheckCircle2 size={17} aria-hidden />
                    <span>
                      ميزانية أولى <strong>1000 دولار</strong>، موزعة بالكامل
                      بأعداد صحيحة غير سالبة.
                    </span>
                  </li>
                  <li>
                    <CheckCircle2 size={17} aria-hidden />
                    <span>
                      سقف البحث والتواصل: <strong>500 دولار</strong> لكل قناة؛
                      البريد: <strong>250 دولارًا</strong>.
                    </span>
                  </li>
                  <li>
                    <CheckCircle2 size={17} aria-hidden />
                    <span>
                      تبرير من <strong>40–600 حرف</strong> لكل قرار، ثم إجابة
                      متابعة بالطول نفسه.
                    </span>
                  </li>
                  <li>
                    <CircleDashed size={17} aria-hidden />
                    <span>
                      قد تتغير ظروف العمل. نحتفظ بالقرارين لفهم طريقة التكيّف.
                    </span>
                  </li>
                </ul>
              </section>
              <div className="notice">
                <strong>ماذا يوثّق التقرير؟</strong>
                <p>
                  قراراتك وتبريراتك ونتائج فحص القواعد. المحاكاة غير مراقبة، ولا
                  تتحقق من هويتك ولا تصدر قرار توظيف.
                </p>
              </div>
              <div className="form-actions">
                <p className="small muted">
                  استخدم بيانات اصطناعية فقط في النصوص.
                </p>
                <button
                  className="button primary"
                  onClick={() => {
                    updateSession((current) => ({
                      ...current,
                      step: "initial",
                    }));
                    focusStep();
                  }}
                >
                  ابدأ اتخاذ القرار
                  <ArrowLeft size={18} aria-hidden />
                </button>
              </div>
            </div>
          ) : null}
          {session.step === "initial" || session.step === "revised" ? (
            <>
              {session.step === "revised" ? (
                <div className="event-notice">
                  <TrendingDown size={22} aria-hidden />
                  <div>
                    <strong>رسالة من المدير الافتراضي</strong>
                    <p>{SCENARIO.event}</p>
                  </div>
                </div>
              ) : null}
              <div className="surface">
                <BudgetForm
                  key={session.step}
                  phase={session.step}
                  draft={session.drafts[session.step]}
                  onChange={(draft) => {
                    const phase = session.step as "initial" | "revised";
                    updateSession((current) => ({
                      ...current,
                      drafts: { ...current.drafts, [phase]: draft },
                    }));
                  }}
                  onSave={session.step === "initial" ? saveFirst : saveSecond}
                />
              </div>
              <details className="reference-details">
                <summary>
                  الرجوع إلى بيانات الحملة السابقة
                  {session.step === "revised" ? " والقرار الأول" : ""}
                </summary>
                <ScenarioTable />
                {session.step === "revised" && session.first ? (
                  <div className="previous-decision">
                    <h3>قرارك الأول المحفوظ</h3>
                    <p>
                      البحث: {session.first.allocation.search} $ · التواصل:{" "}
                      {session.first.allocation.social} $ · البريد:{" "}
                      {session.first.allocation.email} $
                    </p>
                    <p className="candidate-text">{session.first.rationale}</p>
                  </div>
                ) : null}
              </details>
              {session.step === "revised" ? (
                <button
                  className="button subtle back-button"
                  onClick={() => {
                    updateSession((current) => ({
                      ...current,
                      step: "initial",
                    }));
                    focusStep();
                  }}
                >
                  <ArrowRight size={16} aria-hidden />
                  تعديل القرار الأول
                </button>
              ) : null}
            </>
          ) : null}
          {session.step === "interview" ? (
            <div className="surface interview-surface">
              {loading ? (
                <div className="loading-state" role="status">
                  <LoaderCircle size={26} className="spin" aria-hidden />
                  <h2>نجهّز سؤال المتابعة…</h2>
                  <p>قراراتك محفوظة. سيظهر السؤال هنا.</p>
                </div>
              ) : session.question ? (
                <>
                  <p
                    className={
                      session.question.source === "gemini"
                        ? "source-label live"
                        : "source-label"
                    }
                  >
                    {session.question.source === "gemini"
                      ? "سؤال مخصص — مولّد حيًا بواسطة Gemini"
                      : "سؤال احتياطي — خدمة الذكاء الاصطناعي غير متاحة"}
                  </p>
                  <h2 className="followup-question">
                    {session.question.question}
                  </h2>
                  <details className="question-references">
                    <summary>ما الأدلة التي يشير إليها السؤال؟</summary>
                    <ul>
                      {buildInterviewContext({
                        first: session.first!,
                        second: session.second!,
                      })
                        .evidence.filter((item) =>
                          session.question?.evidence_ids.includes(item.id),
                        )
                        .map((item) => (
                          <li key={item.id}>
                            {item.label}: <b>{item.value}</b>
                          </li>
                        ))}
                    </ul>
                  </details>
                  <form onSubmit={finish} noValidate>
                    <label htmlFor="followup-answer">
                      إجابتك على سؤال المتابعة
                    </label>
                    <p id="answer-hint" className="field-hint">
                      اذكر كيف ستتحقق من أثر قرارك. من 40 إلى 600 حرف، دون
                      بيانات شخصية.
                    </p>
                    <textarea
                      id="followup-answer"
                      rows={5}
                      maxLength={600}
                      value={session.answer}
                      onChange={(event) =>
                        updateSession((current) => ({
                          ...current,
                          answer: event.target.value,
                        }))
                      }
                      aria-invalid={Boolean(answerError)}
                      aria-describedby={`answer-hint answer-count${answerError ? " answer-error" : ""}`}
                    />
                    <div className="textarea-footer">
                      {answerError ? (
                        <p
                          id="answer-error"
                          className="field-error"
                          role="alert"
                        >
                          {answerError}
                        </p>
                      ) : (
                        <span>ستظهر إجابتك كما كتبتها في التقرير.</span>
                      )}
                      <span id="answer-count" dir="ltr">
                        {session.answer.trim().length} / 600
                      </span>
                    </div>
                    <div className="form-actions">
                      <p className="small muted">
                        لا توجد درجة أو أهلية توظيف آلية.
                      </p>
                      <button className="button primary" type="submit">
                        اعرض تقرير الأدلة
                        <ArrowLeft size={18} aria-hidden />
                      </button>
                    </div>
                  </form>
                </>
              ) : (
                <div className="loading-state">
                  <h2>قراراتك محفوظة.</h2>
                  <p>تابع للحصول على سؤال المتابعة وإكمال المحاكاة.</p>
                  <button
                    className="button primary"
                    onClick={() => {
                      if (session.first && session.second)
                        void requestQuestion({
                          first: session.first,
                          second: session.second,
                        });
                    }}
                  >
                    متابعة إلى السؤال
                    <ArrowLeft size={18} aria-hidden />
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </main>
  );
}
