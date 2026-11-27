"use client";
import { useRef, useState, type FormEvent } from "react";
import { ArrowLeft } from "lucide-react";
import { CHANNELS, SCENARIO, money, type Phase } from "@/lib/scenario";
import {
  decisionSchema,
  draftToInput,
  fieldErrors,
  normalizeDigits,
  type Decision,
  type Draft,
} from "@/lib/validation";

export function BudgetForm({
  phase,
  draft,
  onChange,
  onSave,
}: {
  phase: Phase;
  draft: Draft;
  onChange: (draft: Draft) => void;
  onSave: (decision: Decision) => void;
}) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const formRef = useRef<HTMLFormElement>(null);
  const budget =
    phase === "initial" ? SCENARIO.initialBudget : SCENARIO.revisedBudget;
  const sum = CHANNELS.reduce((value, channel) => {
    const amount = Number(normalizeDigits(draft[channel.id]));
    return value + (Number.isFinite(amount) ? amount : 0);
  }, 0);
  const remaining = budget - sum;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = decisionSchema(phase).safeParse(draftToInput(draft));
    if (!result.success) {
      setErrors(fieldErrors(result.error));
      requestAnimationFrame(() =>
        (
          formRef.current?.querySelector(
            "[aria-invalid='true']",
          ) as HTMLElement | null
        )?.focus(),
      );
      return;
    }
    setErrors({});
    onSave(result.data);
  }

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      noValidate
      className="budget-form"
      aria-label={phase === "initial" ? "القرار الأول" : "القرار المعدّل"}
    >
      <div className="allocation-header">
        <h2>توزيع الميزانية</h2>
        <span className="small muted">المبالغ بالدولار الأمريكي</span>
      </div>
      <div className="allocation-fields">
        {CHANNELS.map((channel) => {
          const error = errors[`allocation.${channel.id}`];
          const id = `${phase}-${channel.id}`;
          const cap =
            phase === "initial" ? channel.initialCap : channel.revisedCap;
          return (
            <div
              className={`allocation-row ${error ? "has-error" : ""}`}
              key={channel.id}
            >
              <div className="channel-label">
                <label htmlFor={id}>
                  <span
                    className="channel-dot"
                    style={{ background: channel.color }}
                  />
                  {channel.name}
                </label>
                <p id={`${id}-hint`}>
                  تكلفة شراء سابقة: {channel.cpa} $ · السقف: {cap} $
                </p>
              </div>
              <div className="amount-field">
                <div className="input-unit">
                  <input
                    id={id}
                    name={channel.id}
                    value={draft[channel.id]}
                    onChange={(event) =>
                      onChange({ ...draft, [channel.id]: event.target.value })
                    }
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    maxLength={12}
                    autoComplete="off"
                    aria-invalid={Boolean(error)}
                    aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
                  />
                  <span aria-hidden>$</span>
                </div>
                {error ? (
                  <p className="field-error" id={`${id}-error`}>
                    {error}
                  </p>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
      <div
        className={`budget-total ${remaining === 0 ? "balanced" : ""}`}
        aria-live="polite"
      >
        <div>
          <span>الإجمالي الموزع</span>
          <strong>
            <bdi>{money(sum)}</bdi> <small>من {money(budget)}</small>
          </strong>
        </div>
        <span>
          {remaining === 0
            ? "الميزانية موزعة بالكامل"
            : remaining > 0
              ? `متبقي ${money(remaining)}`
              : `تجاوز بمقدار ${money(-remaining)}`}
        </span>
        <div className="budget-track">
          <div
            style={{
              width: `${Math.max(0, Math.min(100, (sum / budget) * 100))}%`,
            }}
          />
        </div>
      </div>
      {errors.allocation ? (
        <p className="field-error total-error" role="alert">
          {errors.allocation}
        </p>
      ) : null}
      <div className="rationale-field">
        <label htmlFor={`${phase}-rationale`}>
          {phase === "initial"
            ? "لماذا اخترت هذا التوزيع؟"
            : "ما الذي تغيّر في قرارك، ولماذا؟"}
        </label>
        <p id={`${phase}-rationale-hint`} className="field-hint">
          اربط تبريرك بالبيانات والقيود. اكتب 40–600 حرف، دون بيانات شخصية.
        </p>
        <textarea
          id={`${phase}-rationale`}
          name="rationale"
          rows={4}
          maxLength={600}
          value={draft.rationale}
          onChange={(event) =>
            onChange({ ...draft, rationale: event.target.value })
          }
          aria-invalid={Boolean(errors.rationale)}
          aria-describedby={`${phase}-rationale-hint ${phase}-count${errors.rationale ? ` ${phase}-rationale-error` : ""}`}
          placeholder="اشرح المفاضلة التي أجريتها بين القنوات…"
        />
        <div className="textarea-footer">
          {errors.rationale ? (
            <p className="field-error" id={`${phase}-rationale-error`}>
              {errors.rationale}
            </p>
          ) : (
            <span>جودة التبرير يراجعها إنسان؛ طول النص يُفحص آليًا.</span>
          )}
          <span id={`${phase}-count`} dir="ltr">
            {draft.rationale.trim().length} / 600
          </span>
        </div>
      </div>
      <div className="form-actions">
        <p className="small muted">سيُحفظ القرار وتبريره ضمن سجل الأدلة.</p>
        <button className="button primary" type="submit">
          {phase === "initial" ? "احفظ القرار وتابع" : "احفظ التعديل وتابع"}
          <ArrowLeft size={18} aria-hidden />
        </button>
      </div>
    </form>
  );
}
