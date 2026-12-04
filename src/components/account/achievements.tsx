"use client";
import Link from "next/link";
import { CertificateStatus } from "../certificates/status";
import { useState } from "react";
import { Award, ArrowLeft, FileCheck2, Play, CheckCircle2 } from "lucide-react";
import {
  adapters,
  type CloudSummary,
  type CloudRecord,
} from "@/lib/cloud/codec";
import {
  journeyProgress,
  kindTrack,
  storedInsights,
} from "@/lib/assessment/progress";
import { useLocalActivity } from "../assessment/local-activity";
import { tracks } from "@/lib/tracks";
import styles from "./achievements.module.css";

function dateOf(payload: unknown): string | null {
  const p = payload as {
    startedAt?: string;
    completedAt?: string;
    attemptHistory?: { at: string }[];
    writing?: { startedAt: string; attemptHistory: { at: string }[] };
    first?: { savedAt: string };
    second?: { savedAt: string };
    change?: { revealedAt: string };
    reading?: { result: { submittedAt: string } };
    listening?: { result: { submittedAt: string } };
  };
  return (
    [
      p.completedAt,
      p.attemptHistory?.at(-1)?.at,
      p.writing?.attemptHistory.at(-1)?.at,
      p.startedAt,
      p.first?.savedAt,
      p.second?.savedAt,
      p.change?.revealedAt,
      p.reading?.result.submittedAt,
      p.listening?.result.submittedAt,
    ]
      .filter((v): v is string => !!v)
      .sort()
      .at(-1) ?? null
  );
}
export function Achievements({
  cloud = [],
  more = false,
  opened,
  onOpen,
  cloudLoading = false,
}: {
  cloud?: CloudSummary[];
  more?: boolean;
  opened?: CloudRecord | null;
  onOpen?: (item: CloudSummary) => void;
  cloudLoading?: boolean;
}) {
  const { candidates, loading, invalid, readError } = useLocalActivity();
  const [insightKind, setInsightKind] = useState("all");
  const [tab, setTab] = useState("overview");
  const panels = [
    ["overview", "نظرة عامة", "achievement-overview"],
    ["tracks", "مساراتي", "my-tracks"],
    ["insights", "نتائج وتحسينات", "skills-insights"],
    ["history", "سجل المحاولات", "attempt-history"],
    ["certificates", "شهاداتي", "my-certificates"],
  ];
  const records = [
    ...candidates.map((c) => ({
      kind: c.kind,
      id: c.id,
      payload: c.payload,
      source: "local" as const,
      progress: journeyProgress(c.kind, c.payload).percent,
      date: dateOf(c.payload),
      complete: journeyProgress(c.kind, c.payload).complete,
    })),
    ...cloud
      .filter(
        (c) => !candidates.some((l) => l.id === c.id && l.kind === c.kind),
      )
      .map((c) => ({
        kind: c.kind,
        id: c.id,
        payload:
          opened?.id === c.id
            ? (JSON.parse(opened.payloadJson) as unknown)
            : null,
        source: "cloud" as const,
        progress: c.progress?.percent,
        date: c.updatedAt,
        complete: c.state === "complete",
      })),
  ];
  const sorted = records.toSorted((a, b) =>
    (b.date ?? "").localeCompare(a.date ?? ""),
  );
  const unfinished = sorted.find((r) => !r.complete);
  const completed = records.filter((r) => r.complete).length;
  const reports = records.filter(
    (r) =>
      r.complete ||
      (r.progress ?? 0) > 0 ||
      (r.payload && storedInsights(r.payload).length > 0),
  ).length;
  const allCheckCount = records.reduce(
    (sum, r) => sum + (r.payload ? storedInsights(r.payload).length : 0),
    0,
  );
  const selected = records.filter(
    (r) => r.payload && (insightKind === "all" || r.kind === insightKind),
  );
  const checks = selected.flatMap((r) =>
    storedInsights(r.payload).map((c) => ({ ...c, kind: r.kind })),
  );
  const strengths = [
    ...new Set(
      checks
        .filter((c) => c.passed)
        .map((c) => `${adapters[c.kind].title}: ${c.label}`),
    ),
  ];
  const improvements = [
    ...new Set(
      checks
        .filter((c) => !c.passed)
        .map((c) => `${adapters[c.kind].title}: ${c.label}`),
    ),
  ];
  const eventSeen = records.some(
    (r) =>
      (r.progress ?? (r.complete ? 100 : 0)) >=
      (r.kind === "english-four-skills" ? 60 : 50),
  );
  const localSame =
    opened &&
    candidates.find((c) => c.kind === opened.kind && c.id !== opened.id);
  const before = localSame?.payload as
    { taskVersion?: number; taskId?: string } | undefined;
  const after = opened
    ? (JSON.parse(opened.payloadJson) as {
        taskVersion?: number;
        taskId?: string;
      })
    : null;
  const compatible = !!(
    before &&
    after &&
    before.taskVersion &&
    before.taskVersion === after.taskVersion &&
    before.taskId === after.taskId
  );
  const prior = compatible ? storedInsights(before) : [];
  const comparison = compatible
    ? storedInsights(after).filter((c) =>
        prior.some(
          (p) =>
            p.stage === c.stage && p.label === c.label && p.passed !== c.passed,
        ),
      )
    : [];
  return (
    <div className={styles.root}>
      {readError && (
        <p role="alert">
          تعذر قراءة تقدم الجهاز. أعد تحميل الصفحة؛ لم تُحذف محاولاتك ولم تُرفع.
        </p>
      )}
      <div className={styles.sections}>
        <div
          role="tablist"
          aria-label="أقسام إنجازاتي"
          onKeyDown={(e) => {
            const i = panels.findIndex((p) => p[0] === tab);
            const next =
              e.key === "ArrowLeft"
                ? (i + 1) % panels.length
                : e.key === "ArrowRight"
                  ? (i + panels.length - 1) % panels.length
                  : e.key === "Home"
                    ? 0
                    : e.key === "End"
                      ? panels.length - 1
                      : -1;
            if (next >= 0) {
              e.preventDefault();
              setTab(panels[next][0]);
              document
                .getElementById("achievement-tab-" + panels[next][0])
                ?.focus();
            }
          }}
        >
          {panels.map(([id, label, control]) => (
            <button
              key={id}
              id={"achievement-tab-" + id}
              role="tab"
              aria-controls={control}
              aria-selected={tab === id}
              tabIndex={tab === id ? 0 : -1}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <a href="#account-settings">الحساب والحفظ</a>
      </div>
      <section
        id="my-certificates"
        role="tabpanel"
        aria-labelledby="achievement-tab-certificates"
        hidden={tab !== "certificates"}
      >
        <CertificateStatus />
      </section>
      <section
        id="achievement-overview"
        aria-busy={loading || cloudLoading}
        role="tabpanel"
        aria-labelledby="achievement-tab-overview"
        hidden={tab !== "overview"}
      >
        <h2 id="overview-title">رحلتك بالأرقام</h2>
        <p className={styles.note}>
          محاولات الجهاز والمحاولات السحابية المحمّلة، دون تكرار المعرّف نفسه.{" "}
          {more ? "توجد صفحات سحابية أقدم؛ الأعداد جزئية حتى تحميلها." : ""}{" "}
          النسخة المحلية المختلفة تبقى مصدر التقدم المعروض إلى حين مراجعة
          التعارض.
        </p>
        {(loading || cloudLoading) && <p>جارٍ تحميل بيانات الرحلة…</p>}
        <dl className={styles.stats}>
          {[
            ["المحاولات", records.length],
            ["تسليمات مكتملة", completed],
            ["قيد الإنجاز", records.length - completed],
            ["تقارير ذات أدلة مثبتة", reports],
            [
              "مسارات بدأتَها",
              new Set(records.map((r) => kindTrack[r.kind])).size,
            ],
            ["فحوص متاحة في النسخ المفتوحة", allCheckCount],
          ].map(([title, value]) => (
            <div key={title}>
              <dt>{title}</dt>
              <dd>{loading ? "…" : value}</dd>
            </div>
          ))}
        </dl>
      </section>
      {invalid.length > 0 && (
        <p role="alert">
          بعض محاولات الجهاز غير قابلة للقراءة؛ بقيت محفوظة ولم تُستبدل. راجع قسم
          الحفظ.
        </p>
      )}
      {unfinished ? (
        <section className={styles.continue} aria-label="تابع من حيث توقفت">
          <Play size={22} aria-hidden />
          <div>
            <h2>تابع من حيث توقفت</h2>
            <p>
              {adapters[unfinished.kind].title} ·{" "}
              {unfinished.source === "local"
                ? "نسخة الجهاز"
                : "نسخة الحساب — تتطلب مراجعة الاستعادة"}
            </p>
            <small>
              آخر توقيت مسجل:{" "}
              {unfinished.date
                ? new Date(unfinished.date).toLocaleString("ar-SA", {
                    timeZone: "Asia/Riyadh",
                  })
                : "غير متاح"}
              . لا نسجل توقيت كل تعديل.
            </small>
          </div>
          {unfinished.source === "local" ? (
            <Link
              className="button primary"
              href={adapters[unfinished.kind].route}
            >
              متابعة المحاولة <ArrowLeft size={16} aria-hidden />
            </Link>
          ) : (
            <button
              className="button primary"
              onClick={() => {
                const item = cloud.find((c) => c.id === unfinished.id);
                if (item) onOpen?.(item);
              }}
            >
              مراجعة النسخة واستئنافها
            </button>
          )}
        </section>
      ) : (
        !loading && (
          <p className={styles.empty}>
            ابدأ مهمة من مساراتك، أو راجع تقرير محاولة مكتملة. لا تُنشأ محاولة
            جديدة عند فتح روابط المتابعة.
          </p>
        )
      )}
      <section
        id="my-tracks"
        role="tabpanel"
        aria-labelledby="achievement-tab-tracks"
        hidden={tab !== "tracks"}
      >
        <h2 id="my-tracks-title">مساراتي</h2>
        <div className={styles.tracks}>
          {tracks.map((track) => {
            const attempts = sorted.filter(
              (r) => kindTrack[r.kind] === track.id,
            );
            const taskKinds =
              track.id === "english"
                ? ["english-four-skills", "english"]
                : track.id === "marketing"
                  ? ["marketing-adaptive"]
                  : [];
            const divisor = taskKinds.length || 1;
            const byKind =
              track.id === "marketing"
                ? [
                    attempts
                      .filter((a) => a.kind.startsWith("marketing"))
                      .reduce(
                        (v, a) =>
                          Math.max(
                            v,
                            a.payload
                              ? journeyProgress(a.kind, a.payload).percent
                              : (a.progress ?? (a.complete ? 100 : 0)),
                          ),
                        0,
                      ),
                  ]
                : taskKinds.length
                  ? taskKinds.map((k) =>
                      attempts
                        .filter((a) => a.kind === k)
                        .reduce(
                          (v, a) =>
                            Math.max(
                              v,
                              a.payload
                                ? journeyProgress(a.kind, a.payload).percent
                                : (a.progress ?? (a.complete ? 100 : 0)),
                            ),
                          0,
                        ),
                    )
                  : [
                      attempts.reduce(
                        (v, a) =>
                          Math.max(
                            v,
                            a.payload
                              ? journeyProgress(a.kind, a.payload).percent
                              : (a.progress ?? (a.complete ? 100 : 0)),
                          ),
                        0,
                      ),
                    ];
            const percent = Math.floor(
                byKind.reduce((s, v) => s + v, 0) / divisor,
              ),
              latest = attempts[0];
            const partial = attempts.some(
              (a) => !a.payload && a.progress === undefined && !a.complete,
            );
            return (
              <article key={track.id}>
                <div className={styles.trackTitle}>
                  <h3>{track.name}</h3>
                  <span>{track.ready ? "متاح الآن" : "قيد التطوير"}</span>
                </div>
                <p>
                  {attempts.length
                    ? `${attempts.length} محاولة ظاهرة`
                    : "لم تبدأ بعد"}
                </p>
                <progress
                  value={percent}
                  max={100}
                  aria-label={`تقدم مهام ${track.name}`}
                />
                <p>
                  {percent}% من متطلبات مهام المسار{" "}
                  {partial
                    ? "· حد أدنى؛ افتح المسودة السحابية لمعرفة مراحلها"
                    : ""}
                </p>
                <small>
                  {track.id === "english"
                    ? "يشمل المهارات الأربع ومهمة البريد القديمة كمهامتين مستقلتين."
                    : track.id === "marketing"
                      ? "التكيفي والكلاسيكي تجربتان بديلتان؛ تُحسب أعلى محاولة."
                      : "يُحسب أفضل تقدم محفوظ للمهمة المتاحة."}
                </small>
                {latest?.date && (
                  <small>
                    آخر نشاط مسجل:{" "}
                    {new Date(latest.date).toLocaleDateString("ar-SA", {
                      timeZone: "Asia/Riyadh",
                    })}
                  </small>
                )}
                <div className={styles.actions}>
                  {latest?.source === "local" ? (
                    <Link className="button" href={adapters[latest.kind].route}>
                      {latest.complete ? "فتح المهمة والتقرير" : "متابعة العمل"}
                    </Link>
                  ) : latest ? (
                    <button
                      className="button"
                      onClick={() => {
                        const c = cloud.find((c) => c.id === latest.id);
                        if (c) onOpen?.(c);
                      }}
                    >
                      فتح المحاولة والتقرير
                    </button>
                  ) : (
                    <Link className="text-link" href={track.href}>
                      ابدأ المسار <ArrowLeft size={15} aria-hidden />
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
        <details>
          <summary>ما الفرق بين تقدم المسار والمحاولة؟</summary>
          <p>
            تقدم المسار متوسط أفضل نسبة إنجاز لكل مهمة متاحة، والمهام التي لم
            تبدأ تُحسب صفرًا. التسويق ببدائله مهمة واحدة، والإنجليزية مهمتان. لا
            تعني النسبة اجتياز الفحوص أو كفاءة مهنية.
          </p>
        </details>
      </section>
      <section
        id="skills-insights"
        role="tabpanel"
        aria-labelledby="achievement-tab-insights"
        hidden={tab !== "insights"}
        className={styles.insights}
      >
        <h2 id="insights-title">نتائج مثبتة ومجالات للتحسين</h2>
        <label>
          عرض نتائج مهمة{" "}
          <select
            value={insightKind}
            onChange={(e) => setInsightKind(e.target.value)}
          >
            <option value="all">كل المهام — دون مقارنة درجاتها</option>
            {[...new Set(records.map((r) => r.kind))].map((k) => (
              <option key={k} value={k}>
                {adapters[k].title}
              </option>
            ))}
          </select>
        </label>
        <p className={styles.note}>
          من الفحوص المثبتة على الجهاز أو النسخة السحابية المفتوحة فقط. افتح
          تقارير الحساب لمراجعة نتائجها. لا تُستنتج نتائج من حالة «مكتملة» وحدها.
        </p>
        {checks.length ? (
          <div className={styles.insightColumns}>
            <div>
              <h3>فحوص اجتزتَها</h3>
              <ul>
                {strengths.map((s) => (
                  <li key={s}>
                    <CheckCircle2 size={15} aria-hidden />
                    {s}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3>متطلبات لم تُجتز</h3>
              {improvements.length ? (
                <ul>
                  {improvements.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              ) : (
                <p>
                  لا إخفاقات ضمن الفحوص المحمّلة. الجودة المهنية ما زالت تحتاج
                  مراجعة بشرية.
                </p>
              )}
              <p>
                الخطوة التالية: راجع تفاصيل المتطلبات غير المجتازة في تقرير
                المهمة، ثم جرّب نسخة جديدة بعد حفظ أدلتك. لا توجد إجابات نموذجية
                هنا.
              </p>
            </div>
          </div>
        ) : (
          <p className={styles.empty}>
            لا نتائج فحوص مثبتة متاحة في هذه النسخ بعد. أنجز التسليم أو افتح
            تقريرًا محفوظًا.
          </p>
        )}
        {compatible && (
          <div>
            <h3>مقارنة محاولتين متوافقتين</h3>
            <p>
              المهمة والإصدار ونوع الفحص متطابقة؛ نسخة الجهاز مقابل النسخة
              السحابية المفتوحة. لا مقارنة بين مسارين مختلفين.
            </p>
            {comparison.length ? (
              <ul>
                {comparison.map((c, i) => (
                  <li key={i}>
                    {c.stage}: {c.label} —{" "}
                    {c.passed
                      ? "اجتاز في النسخة السحابية"
                      : "لم يجتز في النسخة السحابية"}
                  </li>
                ))}
              </ul>
            ) : (
              <p>لا اختلافات في نتائج الفحوص المشتركة المتاحة.</p>
            )}
          </div>
        )}
      </section>
      <section
        className={styles.badges}
        aria-label="إنجازات مبنية على أحداث"
        hidden={tab !== "overview"}
      >
        <h2>إنجازاتك</h2>
        <p className={styles.note}>
          علامات نشاط داخل بُرهان؛ ليست شهادات مهنية أو إثبات هوية.
        </p>
        <ul>
          {[
            [completed > 0, "إكمال أول مهمة"],
            [reports > 0, "إنشاء أول تقرير بأدلة"],
            [eventSeen, "الوصول إلى أول مستجد"],
            [completed >= 3, "إكمال ثلاث محاولات"],
          ].map(([earned, label]) => (
            <li key={String(label)} data-earned={String(earned)}>
              <Award size={22} aria-hidden />
              <span>{label}</span>
              <small>
                {earned
                  ? "تحقق من الأحداث المتاحة"
                  : "لم يتحقق في البيانات المتاحة"}
              </small>
            </li>
          ))}
        </ul>
      </section>
      <section
        id="attempt-history"
        role="tabpanel"
        aria-labelledby="achievement-tab-history"
        hidden={tab !== "history"}
      >
        <h2>المحاولات على هذا الجهاز</h2>
        <p className={styles.note}>
          خاصة بهذا المتصفح، وقد تعود لمستخدم آخر على الجهاز المشترك. لا تُنسب
          للحساب ولا تُرفع تلقائيًا. تقارير الحساب وسجلها في القسم السحابي أدناه.
        </p>
        {candidates.length ? (
          <div className={styles.history}>
            {candidates.map((c) => {
              const p = journeyProgress(c.kind, c.payload);
              return (
                <article key={c.kind}>
                  <FileCheck2 size={20} aria-hidden />
                  <div>
                    <h3>{adapters[c.kind].title}</h3>
                    <p>
                      {p.complete ? "تسليم مكتمل" : "قيد الإنجاز"} ·{" "}
                      {p.completed}/{p.total} مراحل · {p.percent}%
                    </p>
                    <small>
                      <bdi>{c.id}</bdi>
                    </small>
                  </div>
                  <Link className="button" href={adapters[c.kind].route}>
                    {p.complete ? "عرض التقرير والتنزيل" : "متابعة المحاولة"}
                  </Link>
                </article>
              );
            })}
          </div>
        ) : (
          <p className={styles.empty}>لا توجد محاولات محلية صالحة للعرض.</p>
        )}
      </section>
    </div>
  );
}
