"use client";
import { accounts, hosts, type SocEvent } from "@/lib/soc-task/scenario";
import {
  ids,
  readSoc,
  severities,
  verdicts,
  type SocFiles,
  type SocClaim,
  type SocScope,
} from "@/lib/soc-task/task";
import type { Artifact } from "@/lib/assessment/attempt";
import styles from "./soc.module.css";
export function EvidencePicker({
  label,
  choices,
  value,
  onChange,
}: {
  label: string;
  choices: string[];
  value: string[];
  onChange: (ids: string[]) => void;
}) {
  const options = [...new Set([...choices, ...value])];
  return (
    <fieldset className={styles.refs}>
      <legend>{label}</legend>
      {!options.length && <p>اختر سجلات من الجدول أولًا.</p>}
      <div>
        {options.map((id) => (
          <label key={id}>
            <input
              type="checkbox"
              checked={value.includes(id)}
              onChange={() =>
                onChange(
                  value.includes(id)
                    ? value.filter((v) => v !== id)
                    : [...value, id],
                )
              }
            />
            <bdi>{id}</bdi>
            {!choices.includes(id) && <small>ليس ضمن الاختيار الحالي</small>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
export function InvestigationForm({
  artifact,
  events,
  revised,
  edit,
}: {
  artifact: Artifact;
  events: readonly SocEvent[];
  revised: boolean;
  edit: (field: keyof SocFiles, value: string) => void;
}) {
  const d = readSoc(artifact),
    f = d.files;
  const claims = (values: SocClaim[]) => edit("claims", JSON.stringify(values));
  const scope = (values: SocScope[]) => edit("scope", JSON.stringify(values));
  const updateClaim = (i: number, change: Partial<SocClaim>) =>
    claims(d.claims.map((c, n) => (n === i ? { ...c, ...change } : c)));
  const updateScope = (i: number, change: Partial<SocScope>) =>
    scope(d.scope.map((s, n) => (n === i ? { ...s, ...change } : s)));
  function move(index: number, direction: number) {
    const list = [...d.timeline];
    [list[index], list[index + direction]] = [
      list[index + direction],
      list[index],
    ];
    edit("timeline", list.join("\n"));
  }
  return (
    <>
      <section
        className={styles.panel}
        id="soc-timeline"
        aria-labelledby="soc-timeline-title"
      >
        <h2 id="soc-timeline-title">الخط الزمني للحادث</h2>
        <p>
          أضف الأحداث المختارة ثم راجع ترتيبها. أداة الفرز تساعدك ولا تثبت
          السببية أو دقة ساعات المصادر.
        </p>
        <div className={styles.actions}>
          <button
            type="button"
            className="button"
            onClick={() =>
              edit(
                "timeline",
                [...new Set([...d.timeline, ...d.evidence])].join("\n"),
              )
            }
          >
            أضف الأدلة المختارة للخط الزمني
          </button>
          <button
            type="button"
            className="button"
            onClick={() =>
              edit(
                "timeline",
                [...d.timeline]
                  .sort(
                    (a, b) =>
                      (
                        events.find((e) => e.id === a)?.time ?? ""
                      ).localeCompare(
                        events.find((e) => e.id === b)?.time ?? "",
                      ) || a.localeCompare(b),
                  )
                  .join("\n"),
              )
            }
          >
            رتّب حسب وقت الحدث
          </button>
        </div>
        {!d.timeline.length && (
          <p className={styles.empty}>
            الخط الزمني فارغ. اختر أدلة وأضفها؛ لا يضيف النظام أحداثًا نيابة عنك.
          </p>
        )}
        <ol className={styles.timeline}>
          {d.timeline.map((id, i) => {
            const event = events.find((e) => e.id === id);
            return (
              <li key={id}>
                <div>
                  <code>{id}</code>
                  <time dir="ltr">{event?.time.slice(11, 19)}</time>
                  <p>{event?.summary}</p>
                  {!d.evidence.includes(id) && (
                    <small>لم يعد ضمن الأدلة المختارة.</small>
                  )}
                </div>
                <div className={styles.actions}>
                  <button
                    type="button"
                    className="button"
                    aria-label={`تقديم ${id}`}
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="button"
                    aria-label={`تأخير ${id}`}
                    disabled={i === d.timeline.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="button"
                    onClick={() =>
                      edit(
                        "timeline",
                        d.timeline.filter((v) => v !== id).join("\n"),
                      )
                    }
                  >
                    إزالة {id} من الخط
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
      <section
        className={styles.panel}
        id="soc-analysis"
        aria-labelledby="soc-analysis-title"
      >
        <h2 id="soc-analysis-title">دفتر التحقيق</h2>
        <label>
          ملاحظات مساحة العمل
          <textarea
            rows={3}
            maxLength={2000}
            aria-label="ملاحظات مساحة العمل"
            value={f.notes}
            onChange={(e) => edit("notes", e.target.value)}
          />
        </label>
        <p className={styles.muted}>
          الملاحظة تصف ما ورد في السجل، والاستنتاج يفسر الأدلة، والافتراض معلومة
          لم تثبت بعد. الفحص يراجع الروابط والطول فقط.
        </p>
        {d.claims.map((c, i) => (
          <fieldset className={styles.editRow} key={i}>
            <legend>عبارة التحقيق {i + 1}</legend>
            <label>
              نوع العبارة {i + 1}
              <select
                aria-label={`نوع العبارة ${i + 1}`}
                value={c.kind}
                onChange={(e) =>
                  updateClaim(i, { kind: e.target.value as SocClaim["kind"] })
                }
              >
                <option value="observation">ملاحظة مرصودة</option>
                <option value="inference">استنتاج</option>
                <option value="assumption">افتراض غير مثبت</option>
              </select>
            </label>
            <label>
              نص العبارة {i + 1}
              <textarea
                rows={2}
                maxLength={500}
                aria-label={`نص العبارة ${i + 1}`}
                value={c.text}
                onChange={(e) => updateClaim(i, { text: e.target.value })}
              />
            </label>
            <EvidencePicker
              label={`مراجع العبارة ${i + 1}`}
              choices={d.evidence}
              value={c.evidenceIds}
              onChange={(values) => updateClaim(i, { evidenceIds: values })}
            />
            <button
              type="button"
              className="button"
              onClick={() => claims(d.claims.filter((_, n) => n !== i))}
            >
              إزالة العبارة {i + 1}
            </button>
          </fieldset>
        ))}
        <button
          type="button"
          className="button"
          disabled={d.claims.length >= 8}
          onClick={() =>
            claims([
              ...d.claims,
              { kind: "observation", text: "", evidenceIds: [] },
            ])
          }
        >
          أضف عبارة تحقيق
        </button>
        <h3>نطاق الأجهزة والحسابات</h3>
        <p>
          اربط كل زوج بسجل يذكر الجهاز والحساب معًا. «مرصود» يصف وجودهما في السجل
          ولا يؤكد اختراقهما.
        </p>
        {d.scope.map((s, i) => (
          <fieldset className={styles.editRow} key={i}>
            <legend>نطاق {i + 1}</legend>
            <div className={styles.formGrid}>
              <label>
                جهاز النطاق {i + 1}
                <select
                  aria-label={`جهاز النطاق ${i + 1}`}
                  value={s.host}
                  onChange={(e) =>
                    updateScope(i, { host: e.target.value as SocScope["host"] })
                  }
                >
                  <option value="">حدد الجهاز</option>
                  {hosts.map((h) => (
                    <option key={h}>{h}</option>
                  ))}
                </select>
              </label>
              <label>
                حساب النطاق {i + 1}
                <select
                  aria-label={`حساب النطاق ${i + 1}`}
                  value={s.account}
                  onChange={(e) =>
                    updateScope(i, {
                      account: e.target.value as SocScope["account"],
                    })
                  }
                >
                  <option value="">حدد الحساب</option>
                  {accounts.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </label>
              <label>
                أساس النطاق {i + 1}
                <select
                  aria-label={`أساس النطاق ${i + 1}`}
                  value={s.basis}
                  onChange={(e) =>
                    updateScope(i, {
                      basis: e.target.value as SocScope["basis"],
                    })
                  }
                >
                  <option value="observed">ظهور مرصود في السجلات</option>
                  <option value="suspected">اشتباه تأثر يحتاج تحققًا</option>
                </select>
              </label>
            </div>
            <EvidencePicker
              label={`مراجع النطاق ${i + 1}`}
              choices={d.evidence}
              value={s.evidenceIds}
              onChange={(values) => updateScope(i, { evidenceIds: values })}
            />
            <button
              type="button"
              className="button"
              onClick={() => scope(d.scope.filter((_, n) => n !== i))}
            >
              إزالة النطاق {i + 1}
            </button>
          </fieldset>
        ))}
        <button
          type="button"
          className="button"
          disabled={d.scope.length >= 6}
          onClick={() =>
            scope([
              ...d.scope,
              { host: "", account: "", basis: "suspected", evidenceIds: [] },
            ])
          }
        >
          أضف جهازًا وحسابًا
        </button>
      </section>
      <section
        className={styles.panel}
        id="soc-decision"
        aria-labelledby="soc-decision-title"
      >
        <h2 id="soc-decision-title">التصنيف وخطة الاستجابة</h2>
        <div className={styles.formGrid}>
          <label>
            تصنيف ALERT-101
            <select
              aria-label="تصنيف ALERT-101"
              value={f.primaryVerdict}
              onChange={(e) => edit("primaryVerdict", e.target.value)}
            >
              {Object.entries(verdicts).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            تصنيف ALERT-102
            <select
              aria-label="تصنيف ALERT-102"
              value={f.backupVerdict}
              onChange={(e) => edit("backupVerdict", e.target.value)}
            >
              {Object.entries(verdicts).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            خطورة الحالة
            <select
              aria-label="خطورة الحالة"
              value={f.severity}
              onChange={(e) => edit("severity", e.target.value)}
            >
              {Object.entries(severities).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <EvidencePicker
          label="أدلة تصنيف ALERT-101"
          choices={d.evidence}
          value={ids(f.primaryEvidence)}
          onChange={(values) => edit("primaryEvidence", values.join("\n"))}
        />
        <EvidencePicker
          label="أدلة تصنيف ALERT-102"
          choices={d.evidence}
          value={ids(f.backupEvidence)}
          onChange={(values) => edit("backupEvidence", values.join("\n"))}
        />
        <label>
          تبرير التصنيف والخطورة
          <textarea
            rows={3}
            maxLength={1200}
            aria-label="تبرير التصنيف والخطورة"
            value={f.reason}
            onChange={(e) => edit("reason", e.target.value)}
          />
          <small>
            20–1200 حرفًا؛ اشرح الأدلة والبدائل وحدود اليقين، لا تكتفِ بتسمية
            التصنيف.
          </small>
        </label>
        <label>
          خطة الاحتواء أو التصعيد
          <textarea
            rows={3}
            maxLength={2000}
            aria-label="خطة الاحتواء أو التصعيد"
            value={f.response}
            onChange={(e) => edit("response", e.target.value)}
          />
          <small>
            20–2000 حرف؛ خطة مقترحة لدور L1 فقط. لن ينفّذ التطبيق عزلًا أو حظرًا أو
            اتصالًا.
          </small>
        </label>
        <EvidencePicker
          label="أدلة خطة الاستجابة"
          choices={d.evidence}
          value={ids(f.responseEvidence)}
          onChange={(values) => edit("responseEvidence", values.join("\n"))}
        />
        <label>
          المعلومات الناقصة قبل الجزم
          <textarea
            rows={3}
            maxLength={1200}
            aria-label="المعلومات الناقصة قبل الجزم"
            value={f.missing}
            onChange={(e) => edit("missing", e.target.value)}
          />
          <small>20–1200 حرف؛ ما الذي تحتاج إلى جمعه أو تأكيده؟</small>
        </label>
        {revised && (
          <label>
            ما الذي تغيّر ولماذا راجعت القرار؟
            <textarea
              rows={3}
              maxLength={1200}
              aria-label="ما الذي تغيّر ولماذا راجعت القرار؟"
              value={f.change}
              onChange={(e) => edit("change", e.target.value)}
            />
            <small>
              20–1200 حرف؛ اذكر أثر السجلات الجديدة على الخطورة والخطة، حتى إن
              بقي التصنيف كما هو.
            </small>
          </label>
        )}
      </section>
    </>
  );
}
