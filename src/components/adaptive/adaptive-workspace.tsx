"use client";
import { AccountSaveLink } from "@/components/account/save-link";
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { CircleHelp, ClipboardList, History } from "lucide-react";
import { z } from "zod";
import { newAttempt, type Attempt } from "@/lib/adaptive/attempt";
import { saveAttempt, useAttempt } from "@/lib/adaptive/attempt-store";
import {
  campaignChannels,
  caseKeySchema,
  cases,
  changeSchema,
  evidenceValue,
  revisedLimits,
} from "@/lib/adaptive/cases";
import {
  adaptiveFallback,
  followUpContext,
  validateAdaptiveQuestion,
} from "@/lib/adaptive/follow-up";
import type { Plan } from "@/lib/adaptive/plan";
import { interviewQuestionSchema } from "@/lib/interview";
import { explanationSchema } from "@/lib/validation";
import { AdaptiveReport, limitsNotice } from "./adaptive-report";
import { CampaignForm } from "./campaign-form";

async function request<T>(schema: z.ZodType<T>, body: object): Promise<T> {
  const response = await fetch("/api/adaptive-simulation", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error("Request failed");
  return schema.parse(await response.json());
}

const now = () => new Date().toISOString();

export function AdaptiveWorkspace() {
  const { attempt, storage } = useAttempt();
  const active = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showPartial, setShowPartial] = useState(false);

  async function run(task: () => Promise<void>, failure: string) {
    if (active.current) return;
    active.current = true;
    setBusy(true);
    setError("");
    try {
      await task();
    } catch {
      setError(failure);
    } finally {
      active.current = false;
      setBusy(false);
    }
  }

  function start() {
    void run(async () => {
      const key = await request(caseKeySchema, { action: "start" });
      const next = newAttempt(key, crypto.randomUUID(), now());
      saveAttempt((current) => current ?? next);
    }, "تعذّر تعيين حالة. حاول مرة أخرى.");
  }
  function reveal(current: Attempt, accepted?: Plan) {
    const first = current.first?.plan ?? accepted;
    if (!first || current.change || active.current) return;
    if (!current.first)
      saveAttempt((stored) =>
        stored?.id === current.id && !stored.first
          ? {
              ...stored,
              first: { plan: first, savedAt: now() },
              secondDraft: { ...stored.firstDraft, rationale: "" },
            }
          : stored,
      );
    void run(async () => {
      const data = await request(changeSchema, {
        action: "reveal",
        key: current.key,
        first,
      });
      saveAttempt((stored) =>
        stored?.id === current.id && stored.first && !stored.change
          ? { ...stored, change: { data, revealedAt: now() } }
          : stored,
      );
    }, "حُفظت الخطة الأولى في هذه المحاولة. تعذّر تحميل المستجد. أعد المحاولة.");
  }
  function ask(current: Attempt) {
    if (!current.first || !current.second || !current.change) return;
    const first = current.first.plan;
    const second = current.second.plan;
    const context = followUpContext(
      current.key,
      current.change.data,
      first,
      second,
    );
    void run(async () => {
      let question;
      try {
        const result = await request(interviewQuestionSchema, {
          action: "question",
          key: current.key,
          first,
          second,
        });
        validateAdaptiveQuestion(
          {
            question: result.question,
            evidence_ids: result.evidence_ids,
            question_type: result.question_type,
          },
          context,
        );
        question = result;
      } catch {
        question = adaptiveFallback(context, "client_connection");
      }
      saveAttempt((stored) =>
        stored?.id === current.id && !stored.question
          ? { ...stored, question }
          : stored,
      );
    }, "تعذّر إعداد السؤال. حاول مرة أخرى.");
  }

  function complete(event: FormEvent) {
    event.preventDefault();
    if (!attempt?.question) return;
    const result = explanationSchema.safeParse(attempt.answer);
    if (!result.success) {
      setError(result.error.issues[0].message);
      return;
    }
    setShowPartial(false);
    setError("");
    saveAttempt((stored) =>
      stored?.id === attempt.id
        ? { ...stored, answer: result.data, completedAt: now() }
        : stored,
    );
  }

  const campaign = attempt ? cases[attempt.key.caseId] : null;
  const step = attempt?.completedAt
    ? 4
    : attempt?.second
      ? 3
      : attempt?.change
        ? 2
        : 1;
  return (
    <main id="main" className="page-width adaptive-workspace">
      <AccountSaveLink kind="marketing-adaptive" />
      <header className="adaptive-header">
        <div>
          <p className="adaptive-kicker">عينة عمل · التسويق الرقمي</p>
          <h1>محاكاة العمل التكيفية</h1>
          <p>
            {campaign
              ? `${campaign.name} · ${campaign.title}`
              : "أعدّ خطة حملة، ثم عدّلها عند تغير ظروف العمل."}
          </p>
        </div>
        {attempt && (
          <button
            type="button"
            className="button"
            disabled={busy}
            onClick={() => {
              if (
                !window.confirm("حذف المحاولة التكيفية المحلية والبدء من جديد؟")
              )
                return;
              saveAttempt(() => null);
              setError("");
              setShowPartial(false);
            }}
          >
            بدء محاولة جديدة
          </button>
        )}
      </header>
      <aside className="adaptive-notice">
        <CircleHelp size={18} aria-hidden="true" />
        <p>{limitsNotice} تُحفظ المحاولة في هذا المتصفح.</p>
      </aside>
      {storage === "unavailable" && (
        <p role="status" className="adaptive-error">
          تعذّر التخزين في المتصفح. قد تفقد المحاولة عند إعادة التحميل.
        </p>
      )}
      {storage === "invalid" && (
        <p role="status" className="adaptive-error">
          تعذّر استعادة المحاولة المحلية. ابدأ محاولة جديدة.
        </p>
      )}
      {error && (
        <p role="alert" className="adaptive-error">
          {error}
        </p>
      )}
      {!attempt || !campaign ? (
        <section className="adaptive-section adaptive-start">
          <ClipboardList size={32} aria-hidden="true" />
          <h2>ابدأ بتكليف من فريق التسويق</h2>
          <p>
            ستُعيَّن لك حالة اصطناعية. استخدم البيانات لاختيار ميزانية ومؤشر أداء
            ومرجع لكل قناة.
          </p>
          <div className="adaptive-actions">
            <button
              type="button"
              className="button primary"
              onClick={start}
              disabled={busy}
            >
              {busy ? "جارٍ تعيين الحالة…" : "ابدأ المحاولة التكيفية"}
            </button>
            <Link className="button" href="/simulation/classic">
              المحاكاة الأصلية
            </Link>
          </div>
        </section>
      ) : (
        <>
          <ol className="adaptive-steps" aria-label="مراحل المحاولة">
            {["الخطة الأولى", "المستجد والتعديل", "المتابعة", "الأدلة"].map(
              (label, index) => (
                <li
                  key={label}
                  aria-current={index + 1 === step ? "step" : undefined}
                >
                  {label}
                </li>
              ),
            )}
          </ol>
          {!attempt.completedAt && (
            <section className="adaptive-section">
              <div className="adaptive-section-heading">
                <div>
                  <h2>بيانات الحالة</h2>
                  <p>{campaign.brief}</p>
                </div>
                <span className="adaptive-budget" dir="ltr">
                  {campaign.initial.budget} USD
                </span>
              </div>
              <div
                className="table-scroll"
                tabIndex={0}
                role="region"
                aria-label="بيانات الحملة السابقة"
              >
                <table className="data-table">
                  <caption>
                    الحملة السابقة · التحويلات من نوع {campaign.conversion}
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">القناة</th>
                      <th scope="col">الإنفاق</th>
                      <th scope="col">التحويلات</th>
                      <th scope="col">تكلفة التحويل</th>
                    </tr>
                  </thead>
                  <tbody>
                    {campaignChannels.map(({ id, name }) => (
                      <tr key={id}>
                        <th scope="row">{name}</th>
                        <td>{evidenceValue(campaign, id, "spend")} دولار</td>
                        <td>{evidenceValue(campaign, id, "conversions")}</td>
                        <td>{evidenceValue(campaign, id, "cpa")} دولار</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
          {!attempt.first && (
            <CampaignForm
              key={`${attempt.id}-first`}
              caseId={attempt.key.caseId}
              draft={attempt.firstDraft}
              limits={campaign.initial}
              revised={false}
              onChange={(firstDraft) =>
                saveAttempt((stored) =>
                  stored?.id === attempt.id && !stored.first
                    ? { ...stored, firstDraft }
                    : stored,
                )
              }
              onSubmit={(first) => reveal(attempt, first)}
            />
          )}
          {attempt.first && !attempt.change && (
            <section className="adaptive-section">
              <h2>حُفظت الخطة الأولى</h2>
              <button
                type="button"
                className="button primary"
                disabled={busy}
                onClick={() => reveal(attempt)}
              >
                {busy ? "جارٍ تحميل المستجد…" : "اعرض المستجد"}
              </button>
            </section>
          )}
          {attempt.change && (
            <aside
              className="adaptive-notice adaptive-event"
              aria-label="مستجد الحملة"
            >
              <History size={20} aria-hidden="true" />
              <div>
                <strong>مستجد الحملة</strong>
                <p>{attempt.change.data.message}</p>
              </div>
            </aside>
          )}
          {attempt.change && !attempt.second && (
            <CampaignForm
              key={`${attempt.id}-second`}
              caseId={attempt.key.caseId}
              draft={attempt.secondDraft}
              limits={revisedLimits(campaign, attempt.change.data)}
              revised
              onChange={(secondDraft) =>
                saveAttempt((stored) =>
                  stored?.id === attempt.id && !stored.second
                    ? { ...stored, secondDraft }
                    : stored,
                )
              }
              onSubmit={(plan) => {
                setError("");
                saveAttempt((stored) =>
                  stored?.id === attempt.id && !stored.second
                    ? { ...stored, second: { plan, savedAt: now() } }
                    : stored,
                );
              }}
            />
          )}
          {attempt.second && !attempt.completedAt && (
            <section className="adaptive-section adaptive-follow-up">
              <h2>سؤال متابعة</h2>
              {attempt.question ? (
                <form onSubmit={complete}>
                  <p className="adaptive-kicker">
                    {attempt.question.source === "gemini"
                      ? "من Gemini · سؤال مرتبط بخطتك"
                      : "سؤال احتياطي · تعذّر توليد سؤال Gemini صالح"}
                  </p>
                  <p className="adaptive-question">
                    {attempt.question.question}
                  </p>
                  <label className="adaptive-long-field">
                    إجابتك على سؤال المتابعة <small>من 40 إلى 600 حرف</small>
                    <textarea
                      rows={4}
                      value={attempt.answer}
                      maxLength={600}
                      onChange={(event) => {
                        const answer = event.target.value;
                        saveAttempt((stored) =>
                          stored?.id === attempt.id && !stored.completedAt
                            ? { ...stored, answer }
                            : stored,
                        );
                      }}
                    />
                  </label>
                  <button type="submit" className="button primary">
                    أكمل المحاولة واعرض الأدلة
                  </button>
                </form>
              ) : (
                <>
                  <p>
                    يُستخدم الإنفاق والأهداف والمراجع لإعداد سؤال مرتبط بتعديلك.
                  </p>
                  <button
                    type="button"
                    className="button primary"
                    onClick={() => ask(attempt)}
                    disabled={busy}
                  >
                    {busy ? "جارٍ إعداد السؤال…" : "اعرض سؤال المتابعة"}
                  </button>
                </>
              )}
              <button
                className="button"
                type="button"
                aria-expanded={showPartial}
                onClick={() => setShowPartial(!showPartial)}
              >
                {showPartial ? "أخفِ الأدلة الحالية" : "اعرض الأدلة الحالية"}
              </button>
            </section>
          )}
          {(attempt.completedAt || showPartial) && (
            <AdaptiveReport attempt={attempt} />
          )}
        </>
      )}
    </main>
  );
}
