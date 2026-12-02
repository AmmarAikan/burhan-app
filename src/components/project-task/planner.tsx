"use client";
import { useState } from "react";
import type { Artifact } from "@/lib/assessment/attempt";
import {
  readProject,
  phases,
  team,
  type ProjectRow,
  type Risk,
  type Member,
  type Terms,
} from "@/lib/project-task/task";
import styles from "./project.module.css";

function NumberField({
  label,
  value,
  max = 120,
  change,
}: {
  label: string;
  value: number;
  max?: number;
  change: (n: number) => void;
}) {
  return (
    <label className={styles.field}>
      {label}
      <input
        aria-label={label}
        type="number"
        min="0"
        max={max}
        step="1"
        value={value}
        onChange={(e) => change(Number(e.target.value))}
      />
    </label>
  );
}
function Owner({
  label,
  value,
  change,
}: {
  label: string;
  value: Member;
  change: (s: Member) => void;
}) {
  return (
    <label className={styles.field}>
      {label}
      <select
        aria-label={label}
        value={value}
        onChange={(e) => change(e.target.value as Member)}
      >
        {team.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name}
          </option>
        ))}
      </select>
    </label>
  );
}
export function ProjectEditor({
  artifact,
  change,
  revised,
}: {
  artifact: Artifact;
  change: (a: Artifact) => void;
  revised: boolean;
}) {
  const p = readProject(artifact),
    [selected, setSelected] = useState("");
  const current = p.tasks.find((t) => t.id === selected) ?? p.tasks[0];
  function patch(key: string, value: unknown) {
    change({
      ...artifact,
      files: {
        ...artifact.files,
        [key]: typeof value === "string" ? value : JSON.stringify(value),
      },
    });
  }
  function row(data: Partial<ProjectRow>) {
    if (current)
      patch(
        "tasks",
        p.tasks.map((t) => (t.id === current.id ? { ...t, ...data } : t)),
      );
  }
  function risk(id: string, data: Partial<Risk>) {
    patch(
      "risks",
      p.risks.map((r) => (r.id === id ? { ...r, ...data } : r)),
    );
  }
  function move(index: number, offset: number) {
    const tasks = [...p.tasks];
    [tasks[index], tasks[index + offset]] = [
      tasks[index + offset],
      tasks[index],
    ];
    patch("tasks", tasks);
  }
  return (
    <>
      <nav className={styles.actions} aria-label="أقسام المخطط">
        <a href="#project-tasks">المهام</a>
        <a href="#project-resources">الموارد والحدود</a>
        <a href="#project-risks">المخاطر</a>
        <a href="#project-calculation">الجدول والفحوص</a>
      </nav>
      <section
        id="project-tasks"
        className={styles.panel}
        aria-label="محرر مهام المشروع"
      >
        <h2>1. المهام والمخرجات</h2>
        <p>
          حتى 16 مهمة. المراحل من التحليل إلى التدريب تحتاج مهام عمل، ومعلم
          الإطلاق صفري المدة. اختر مهمة واحدة لتحريرها. ترتيب القائمة يختلف عن
          الاعتماديات؛ زر الجدولة يحسب أقرب بدايات دون تسوية الموارد.
        </p>
        <button
          className="button"
          type="button"
          disabled={p.tasks.length >= 16}
          onClick={() => {
            const id = "t-" + crypto.randomUUID().slice(0, 8);
            patch("tasks", [
              ...p.tasks,
              {
                id,
                title: "",
                deliverable: "",
                phase: "requirements",
                start: 0,
                days: 1,
                owner: "analyst",
                hours: 4,
                fixedCost: 0,
                dependencies: [],
                priority: Math.min(p.tasks.length + 1, 16),
                milestone: false,
                supplier: false,
                scope: "core",
              },
            ]);
            setSelected(id);
          }}
        >
          أضف مهمة
        </button>
        <ol className={styles.taskList}>
          {p.tasks.map((t, i) => (
            <li key={t.id}>
              <button
                className="button"
                type="button"
                aria-pressed={current?.id === t.id}
                aria-label={`تحرير مهمة ${i + 1}`}
                onClick={() => setSelected(t.id)}
              >
                {i + 1}. {t.title || "مهمة بلا اسم"}
              </button>
              <div className={styles.actions}>
                <button
                  type="button"
                  className="button"
                  disabled={i === 0}
                  aria-label={`ارفع المهمة ${i + 1}`}
                  onClick={() => move(i, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="button"
                  disabled={i === p.tasks.length - 1}
                  aria-label={`اخفض المهمة ${i + 1}`}
                  onClick={() => move(i, 1)}
                >
                  ↓
                </button>
              </div>
            </li>
          ))}
        </ol>
        {current ? (
          <fieldset className={styles.item}>
            <legend>تحرير: {current.title || "المهمة الجديدة"}</legend>
            <div className={styles.grid}>
              <label className={styles.field}>
                اسم المهمة
                <input
                  aria-label="اسم المهمة"
                  maxLength={100}
                  value={current.title}
                  onChange={(e) => row({ title: e.target.value })}
                />
              </label>
              <label className={styles.field}>
                المخرج المطلوب
                <textarea
                  aria-label="المخرج المطلوب"
                  maxLength={220}
                  value={current.deliverable}
                  onChange={(e) => row({ deliverable: e.target.value })}
                />
              </label>
              <label className={styles.field}>
                مرحلة المهمة
                <select
                  aria-label="مرحلة المهمة"
                  value={current.phase}
                  onChange={(e) =>
                    row({ phase: e.target.value as ProjectRow["phase"] })
                  }
                >
                  {Object.entries(phases).map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <Owner
                label="مسؤول المهمة"
                value={current.owner}
                change={(owner) => row({ owner })}
              />
              <NumberField
                label="بداية المهمة"
                value={current.start}
                change={(start) => row({ start })}
              />
              <NumberField
                label="مدة المهمة بالأيام"
                max={60}
                value={current.days}
                change={(days) => row({ days })}
              />
              <NumberField
                label="ساعات المهمة يوميًا"
                max={8}
                value={current.hours}
                change={(hours) => row({ hours })}
              />
              <NumberField
                label="مصروف المهمة الثابت USD"
                max={20000}
                value={current.fixedCost}
                change={(fixedCost) => row({ fixedCost })}
              />
              <NumberField
                label="أولوية المهمة (1 الأعلى)"
                max={16}
                value={current.priority}
                change={(priority) => row({ priority })}
              />
              <label className={styles.field}>
                نطاق المهمة
                <select
                  aria-label="نطاق المهمة"
                  value={current.scope}
                  onChange={(e) =>
                    row({ scope: e.target.value as ProjectRow["scope"] })
                  }
                >
                  <option value="core">أساسي</option>
                  <option value="optional">اختياري قابل للتفاوض</option>
                </select>
              </label>
            </div>
            <label className={styles.check}>
              <input
                type="checkbox"
                checked={current.milestone}
                onChange={(e) =>
                  row(
                    e.target.checked
                      ? { milestone: true, days: 0, hours: 0, fixedCost: 0 }
                      : { milestone: false, days: 1, hours: 1 },
                  )
                }
              />
              معلم رئيسي (صفر مدة وتكلفة)
            </label>
            <label className={styles.check}>
              <input
                type="checkbox"
                checked={current.supplier}
                onChange={(e) => row({ supplier: e.target.checked })}
              />
              تعتمد على توفر المورد التقني
            </label>
            <fieldset className={styles.item}>
              <legend>اعتماديات المهمة — تنتهي قبل بدايتها</legend>
              {p.tasks
                .filter((t) => t.id !== current.id)
                .map((t) => (
                  <label className={styles.check} key={t.id}>
                    <input
                      type="checkbox"
                      aria-label={`تعتمد على ${t.title || "مهمة بلا اسم"}`}
                      checked={current.dependencies.includes(t.id)}
                      onChange={(e) =>
                        row({
                          dependencies: e.target.checked
                            ? [...current.dependencies, t.id]
                            : current.dependencies.filter((id) => id !== t.id),
                        })
                      }
                    />
                    {t.title || "مهمة بلا اسم"}
                  </label>
                ))}
              {p.tasks.length < 2 && <p>أضف مهمة أخرى لربط الاعتماديات.</p>}
            </fieldset>
            <button
              type="button"
              className="button"
              onClick={() => {
                setSelected("");
                patchAfterDelete();
              }}
            >
              احذف المهمة المحددة
            </button>
          </fieldset>
        ) : (
          <p>المخطط فارغ؛ أضف المهام بنفسك.</p>
        )}
      </section>
      <section
        id="project-resources"
        className={styles.panel}
        aria-label="موارد المشروع وحدوده"
      >
        <h2>2. الموارد والميزانية والموعد</h2>
        <p>
          أسعار USD لكل ساعة؛ نقل مهمة إلى شخص آخر افتراض مهاري يجب تبريره.
          القدرة المخفضة في الأزمة تنطبق قبل بدء المشروع، وليس على عمل منجز.
        </p>
        <div className={styles.grid}>
          {team.map((m) => (
            <div key={m.id}>
              <NumberField
                label={`قدرة ${m.id} اليومية`}
                max={8}
                value={p.resources[m.id]}
                change={(n) =>
                  patch("resources", { ...p.resources, [m.id]: n })
                }
              />
              <small>
                {m.name}: حد {revised && m.id === "developer" ? 3 : m.capacity}{" "}
                ساعات/يوم، {m.rate} USD/ساعة.
              </small>
            </div>
          ))}
        </div>
        <label className={styles.field}>
          حالة حدود الخطة
          <select
            aria-label="حالة حدود الخطة"
            value={p.terms.mode}
            onChange={(e) =>
              patch("terms", {
                ...p.terms,
                mode: e.target.value as Terms["mode"],
                ...(e.target.value === "original"
                  ? { deadline: 30, budget: 18000 }
                  : {}),
              })
            }
          >
            <option value="original">الحدود الأصلية: يوم 30 و18000 USD</option>
            <option value="proposal">طلب تغيير يحتاج موافقة الراعي</option>
          </select>
        </label>
        {p.terms.mode === "proposal" && (
          <div className={styles.notice}>
            <strong>طلب غير معتمد. نجاح الفحص لا يعني موافقة الراعي.</strong>
            <NumberField
              label="الموعد المقترح"
              max={180}
              value={p.terms.deadline}
              change={(deadline) => patch("terms", { ...p.terms, deadline })}
            />
            <NumberField
              label="الميزانية المقترحة USD"
              max={1000000}
              value={p.terms.budget}
              change={(budget) => patch("terms", { ...p.terms, budget })}
            />
            <label className={styles.field}>
              طلب الموافقة والمبرر
              <textarea
                aria-label="طلب الموافقة والمبرر"
                maxLength={800}
                value={p.terms.approvalNote}
                onChange={(e) =>
                  patch("terms", { ...p.terms, approvalNote: e.target.value })
                }
              />
            </label>
          </div>
        )}
      </section>
      <section
        id="project-risks"
        className={styles.panel}
        aria-label="سجل مخاطر المشروع"
      >
        <h2>3. Risk Register</h2>
        <p>
          الدرجة = الاحتمالية × التأثير (كل منهما 1–5). الدرجة ترتيب حسابي وليست
          تقييمًا لجودة الاستجابة أو مبلغ خسارة متوقع.
        </p>
        <button
          type="button"
          className="button"
          disabled={p.risks.length >= 8}
          onClick={() =>
            patch("risks", [
              ...p.risks,
              {
                id: "r-" + crypto.randomUUID().slice(0, 8),
                title: "",
                probability: 3,
                impact: 3,
                response: "",
                owner: "pm",
                rationale: "",
                relatedTasks: [],
              },
            ])
          }
        >
          أضف خطرًا
        </button>
        {p.risks.map((r, i) => (
          <details open className={styles.item} key={r.id}>
            <summary>
              خطر {i + 1}: {r.title || "بلا وصف"} — درجة{" "}
              {r.probability * r.impact}
            </summary>
            <label className={styles.field}>
              وصف الخطر
              <input
                aria-label={`وصف الخطر ${i + 1}`}
                maxLength={180}
                value={r.title}
                onChange={(e) => risk(r.id, { title: e.target.value })}
              />
            </label>
            <div className={styles.grid}>
              <NumberField
                label={`احتمالية الخطر ${i + 1}`}
                max={5}
                value={r.probability}
                change={(probability) => risk(r.id, { probability })}
              />
              <NumberField
                label={`تأثير الخطر ${i + 1}`}
                max={5}
                value={r.impact}
                change={(impact) => risk(r.id, { impact })}
              />
              <Owner
                label={`مسؤول الخطر ${i + 1}`}
                value={r.owner}
                change={(owner) => risk(r.id, { owner })}
              />
            </div>
            <label className={styles.field}>
              خطة الاستجابة
              <textarea
                aria-label={`استجابة الخطر ${i + 1}`}
                maxLength={400}
                value={r.response}
                onChange={(e) => risk(r.id, { response: e.target.value })}
              />
            </label>
            <label className={styles.field}>
              سبب الأولوية وعلاقتها بالقرار
              <textarea
                aria-label={`تبرير الخطر ${i + 1}`}
                maxLength={300}
                value={r.rationale}
                onChange={(e) => risk(r.id, { rationale: e.target.value })}
              />
            </label>
            <fieldset className={styles.item}>
              <legend>المهام المرتبطة بالخطر {i + 1}</legend>
              {p.tasks.map((t) => (
                <label className={styles.check} key={t.id}>
                  <input
                    type="checkbox"
                    aria-label={`الخطر ${i + 1} مرتبط بـ ${t.title || "مهمة بلا اسم"}`}
                    checked={r.relatedTasks.includes(t.id)}
                    onChange={(e) =>
                      risk(r.id, {
                        relatedTasks: e.target.checked
                          ? [...r.relatedTasks, t.id]
                          : r.relatedTasks.filter((id) => id !== t.id),
                      })
                    }
                  />
                  {t.title || "مهمة بلا اسم"}
                </label>
              ))}
            </fieldset>
            <button
              type="button"
              className="button"
              onClick={() =>
                patch(
                  "risks",
                  p.risks.filter((v) => v.id !== r.id),
                )
              }
            >
              احذف الخطر {i + 1}
            </button>
          </details>
        ))}
      </section>
      <section className={styles.panel}>
        <h2>4. الافتراضات والقرارات</h2>
        {[
          ["assumptions", "افتراضات الخطة", 1000],
          ["scopeChanges", "قرارات النطاق", 1000],
          ["explanation", "تبرير الخطة والمفاضلات", 1200],
        ].map(([key, label, max]) => (
          <label key={String(key)} className={styles.field}>
            {String(label)}
            <textarea
              aria-label={String(label)}
              maxLength={Number(max)}
              rows={4}
              value={p[key as "assumptions" | "scopeChanges" | "explanation"]}
              onChange={(e) => patch(String(key), e.target.value)}
            />
            <small>
              {key === "explanation"
                ? "40 حرفًا للأولى، 60 للمعدلة؛ فسر أثر الأزمة والخيارات والموافقات."
                : "20 حرفًا على الأقل؛ النص مكتمل بنيويًا فقط ولا تثبت جودته آليًا."}
            </small>
          </label>
        ))}
      </section>
    </>
  );
  function patchAfterDelete() {
    // One atomic update keeps task/risk references aligned.
    if (!current) return;
    change({
      ...artifact,
      files: {
        ...artifact.files,
        tasks: JSON.stringify(
          p.tasks
            .filter((t) => t.id !== current.id)
            .map((t) => ({
              ...t,
              dependencies: t.dependencies.filter((d) => d !== current.id),
            })),
        ),
        risks: JSON.stringify(
          p.risks.map((r) => ({
            ...r,
            relatedTasks: r.relatedTasks.filter((d) => d !== current.id),
          })),
        ),
      },
    });
  }
}
