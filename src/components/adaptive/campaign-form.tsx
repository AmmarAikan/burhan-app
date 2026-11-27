"use client";
import { useState, type FormEvent } from "react";
import {
  campaignChannels,
  evidenceLabels,
  evidenceValue,
  cases,
  type CaseKey,
  type EvidenceColumn,
} from "@/lib/adaptive/cases";
import {
  metrics,
  parseNumber,
  readDraft,
  type Limits,
  type Plan,
  type PlanDraft,
} from "@/lib/adaptive/plan";
import type { ChannelId } from "@/lib/scenario";
import { fieldErrors } from "@/lib/validation";

export function CampaignForm({
  caseId,
  draft,
  limits,
  revised,
  onChange,
  onSubmit,
}: {
  caseId: CaseKey["caseId"];
  draft: PlanDraft;
  limits: Limits;
  revised: boolean;
  onChange: (value: PlanDraft) => void;
  onSubmit: (plan: Plan) => void;
}) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const campaign = cases[caseId];
  const sum = campaignChannels.reduce(
    (total, { id }) => total + (parseNumber(draft.rows[id].spend) || 0),
    0,
  );
  const update = (
    channel: ChannelId,
    patch: Partial<PlanDraft["rows"][ChannelId]>,
  ) =>
    onChange({
      ...draft,
      rows: { ...draft.rows, [channel]: { ...draft.rows[channel], ...patch } },
    });
  const message = (key: string) =>
    errors[key] ? (
      <span className="adaptive-error" id={`error-${key}`}>
        {errors[key]}
      </span>
    ) : null;
  const fieldState = (key: string) => ({
    "aria-invalid": Boolean(errors[key]),
    "aria-describedby": errors[key] ? `error-${key}` : undefined,
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = readDraft(draft, limits);
    if (!result.success) {
      setErrors(fieldErrors(result.error));
      return;
    }
    setErrors({});
    onSubmit(result.data);
  }

  return (
    <form
      className="adaptive-section"
      onSubmit={submit}
      noValidate
      aria-label={revised ? "الخطة المعدّلة" : "الخطة الأولى"}
    >
      <div className="adaptive-section-heading">
        <div>
          <h2>{revised ? "عدّل خطة الحملة" : "أعدّ خطة الحملة"}</h2>
          <p>
            حدد الإنفاق والهدف وخلية مرجعية لكل قناة. الأهداف المقترحة تُراجع
            مهنيًا.
          </p>
        </div>
        <strong className="adaptive-budget" dir="ltr">
          <output>{sum}</output> / {limits.budget} USD
        </strong>
      </div>
      {Object.keys(errors).length > 0 && (
        <p role="alert" className="adaptive-error">
          {errors.total ?? "راجع الحقول المحددة قبل حفظ الخطة."}
        </p>
      )}
      <div className="adaptive-plan-grid">
        {campaignChannels.map(({ id, name }) => {
          const row = draft.rows[id];
          const key = (field: string) => `rows.${id}.${field}`;
          return (
            <fieldset key={id} className="adaptive-channel">
              <legend>{name}</legend>
              <label>
                الإنفاق بالدولار <small>السقف {limits.caps[id]}</small>
                <input
                  id={`spend-${id}`}
                  inputMode="numeric"
                  dir="ltr"
                  value={row.spend}
                  maxLength={16}
                  onChange={(event) =>
                    update(id, { spend: event.target.value })
                  }
                  {...fieldState(key("spend"))}
                />
                {message(key("spend"))}
              </label>
              <label>
                مؤشر الأداء
                <select
                  id={`metric-${id}`}
                  value={row.metric}
                  onChange={(event) => {
                    const metric = event.target.value as typeof row.metric;
                    update(id, {
                      metric,
                      ...(metric === "paused" ? { target: "" } : {}),
                    });
                  }}
                  {...fieldState(key("metric"))}
                >
                  <option value="">اختر مؤشرًا</option>
                  {Object.entries(metrics).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                {message(key("metric"))}
              </label>
              {row.metric !== "paused" && (
                <label>
                  الهدف {row.metric === "cpa" ? "بالدولار" : ""}
                  <input
                    id={`target-${id}`}
                    inputMode={row.metric === "cpa" ? "decimal" : "numeric"}
                    dir="ltr"
                    value={row.target}
                    maxLength={16}
                    onChange={(event) =>
                      update(id, { target: event.target.value })
                    }
                    {...fieldState(key("target"))}
                  />
                  {message(key("target"))}
                </label>
              )}
              <label>
                الخلية المرجعية من البيانات
                <select
                  id={`reference-${id}`}
                  value={row.reference}
                  onChange={(event) =>
                    update(id, {
                      reference: event.target.value as typeof row.reference,
                    })
                  }
                  {...fieldState(key("reference"))}
                >
                  <option value="">اختر المرجع</option>
                  {(Object.keys(evidenceLabels) as EvidenceColumn[]).map(
                    (column) => (
                      <option key={column} value={column}>
                        {evidenceLabels[column]} ·{" "}
                        {evidenceValue(campaign, id, column)}
                      </option>
                    ),
                  )}
                </select>
                {message(key("reference"))}
              </label>
            </fieldset>
          );
        })}
      </div>
      <label className="adaptive-long-field">
        تبرير {revised ? "التعديل" : "الخطة"} <small>من 40 إلى 600 حرف</small>
        <textarea
          value={draft.rationale}
          maxLength={600}
          rows={3}
          onChange={(event) =>
            onChange({ ...draft, rationale: event.target.value })
          }
          {...fieldState("rationale")}
        />
        {message("rationale")}
      </label>
      <button type="submit" className="button primary">
        {revised ? "احفظ الخطة المعدّلة" : "احفظ الخطة الأولى"}
      </button>
    </form>
  );
}
