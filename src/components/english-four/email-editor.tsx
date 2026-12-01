"use client";
import type { Artifact } from "@/lib/assessment/attempt";
import { mailFields, parseOptions } from "@/lib/english-task/mail";
import styles from "./four.module.css";
export function FourEmailEditor({
  artifact,
  revisedDate,
  rationale,
  edit,
  explain,
}: {
  artifact: Artifact;
  revisedDate?: string;
  rationale: string;
  edit: (field: string, value: string) => void;
  explain: (value: string) => void;
}) {
  const f = artifact.files,
    revised = !!revisedDate;
  return (
    <section
      aria-label={revised ? "Revised writing editor" : "Initial writing editor"}
    >
      <h2 lang="en">{revised ? "Revised Writing" : "Initial Writing"}</h2>
      <p>
        اكتب بريدًا مهنيًا بالإنجليزية. الحقول المنظمة تسجّل قصدك بصورة مستقلة؛
        مطابقتها لا تثبت صحة نص البريد أو جودة اللغة.
      </p>
      {mailFields.map((field) => (
        <label className={styles.field} key={field.id}>
          <strong lang="en">{field.label}</strong>
          <textarea
            aria-label={field.label}
            lang="en"
            dir="ltr"
            rows={field.rows}
            maxLength={field.max}
            value={f[field.id]}
            onChange={(e) => edit(field.id, e.target.value)}
          />
          <small>
            {field.min}–{field.max} حرفًا بعد إزالة الفراغات الطرفية
          </small>
        </label>
      ))}
      <fieldset className={styles.panel}>
        <legend>حقائق الرد المنظمة</legend>
        <label className={styles.field}>
          Order reference
          <input
            aria-label="Order reference"
            dir="ltr"
            maxLength={40}
            value={f.orderId}
            onChange={(e) => edit("orderId", e.target.value)}
          />
        </label>
        <label className={styles.field}>
          Estimated delivery
          <select
            aria-label="Estimated delivery"
            value={f.deliveryDate}
            onChange={(e) => edit("deliveryDate", e.target.value)}
          >
            <option value="">اختر التاريخ</option>
            {(revised
              ? ["2026-12-03", revisedDate!]
              : ["2026-12-02", "2026-12-03", "2026-12-04"]
            ).map((date) => (
              <option key={date} value={date}>
                {date}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.field}>
          Structured action
          <select
            aria-label="Structured action"
            value={f.resolution}
            onChange={(e) => edit("resolution", e.target.value)}
          >
            <option value="">اختر الإجراء</option>
            <option value={revised ? "wait-or-refund" : "delivery-update"}>
              {revised
                ? "Wait or request a full refund"
                : "Delivery update and email follow-up"}
            </option>
            <option value="guaranteed-delivery">Guaranteed delivery</option>
          </select>
        </label>
        {revised && (
          <fieldset>
            <legend>Customer options</legend>
            {(["wait", "refund"] as const).map((option) => (
              <label className={styles.check} key={option}>
                <input
                  type="checkbox"
                  checked={(parseOptions(f.options) ?? []).includes(option)}
                  onChange={(e) => {
                    const before = parseOptions(f.options) ?? [];
                    edit(
                      "options",
                      JSON.stringify(
                        e.target.checked
                          ? [...before, option]
                          : before.filter((v) => v !== option),
                      ),
                    );
                  }}
                />
                {option === "wait"
                  ? "Wait for delivery"
                  : "Request a full refund"}
              </label>
            ))}
          </fieldset>
        )}
      </fieldset>
      <label className={styles.field}>
        تبرير قرارات البريد (يمكن بالعربية)
        <textarea
          aria-label="تبرير قرارات البريد"
          value={rationale}
          rows={3}
          minLength={20}
          maxLength={1200}
          onChange={(e) => explain(e.target.value)}
        />
        <small>20–1200 حرفًا؛ يبقى جزءًا من الأدلة.</small>
      </label>
    </section>
  );
}
