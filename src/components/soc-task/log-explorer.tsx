"use client";
import { useState } from "react";
import {
  alerts,
  emptyFilters,
  filterEvents,
  sources,
  type SocEvent,
} from "@/lib/soc-task/scenario";
import styles from "./soc.module.css";
export function LogExplorer({
  events,
  selected,
  toggle,
}: {
  events: readonly SocEvent[];
  selected: string[];
  toggle: (id: string) => void;
}) {
  const [filters, setFilters] = useState(emptyFilters),
    [activeAlert, setActiveAlert] = useState("");
  const [detail, setDetail] = useState<string | null>(null);
  const rows = filterEvents(events, filters).filter(
    (e) => !activeAlert || e.alert === activeAlert,
  );
  const current = events.find((e) => e.id === detail);
  return (
    <section
      className={styles.panel}
      aria-labelledby="soc-logs-title"
      id="soc-logs"
    >
      <div className={styles.sectionHeading}>
        <div>
          <p className={styles.kicker}>مصادر اصطناعية · UTC</p>
          <h2 id="soc-logs-title">مستكشف السجلات</h2>
        </div>
        <p role="status">
          {rows.length} من {events.length} سجل · {selected.length} دليل مختار
        </p>
      </div>
      <div className={styles.alerts} aria-label="ملخص التنبيهات">
        {alerts.map((a) => (
          <article key={a.id} className={styles.alertCard}>
            <p dir="ltr">{a.id}</p>
            <h3>{a.title}</h3>
            <p>{a.assignedSeverity}</p>
            <p>
              <bdi>{a.host}</bdi> · <bdi>{a.account}</bdi>
            </p>
            <button
              type="button"
              className="button"
              onClick={() => setActiveAlert(a.id)}
            >
              سجلات {a.id}
            </button>
          </article>
        ))}
      </div>
      <div className={styles.filters}>
        <label>
          بحث في السجلات
          <input
            type="search"
            maxLength={200}
            value={filters.query}
            onChange={(e) => setFilters({ ...filters, query: e.target.value })}
            placeholder="معرف، حساب، عنوان IP أو نص…"
          />
        </label>
        <label>
          مصدر السجل
          <select
            aria-label="مصدر السجل"
            value={filters.source}
            onChange={(e) => setFilters({ ...filters, source: e.target.value })}
          >
            <option value="">كل المصادر</option>
            {sources.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          نوع الحدث
          <select
            aria-label="نوع الحدث"
            value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value })}
          >
            <option value="">كل الأنواع</option>
            {[...new Set(events.map((e) => e.type))].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          اسم الجهاز
          <select
            aria-label="اسم الجهاز"
            value={filters.host}
            onChange={(e) => setFilters({ ...filters, host: e.target.value })}
          >
            <option value="">كل الأجهزة</option>
            {[...new Set(events.map((e) => e.host))].map((h) => (
              <option key={h}>{h}</option>
            ))}
          </select>
        </label>
        <label>
          من الوقت (UTC)
          <input
            type="time"
            step="1"
            value={filters.from}
            onChange={(e) => setFilters({ ...filters, from: e.target.value })}
          />
        </label>
        <label>
          إلى الوقت (UTC)
          <input
            type="time"
            step="1"
            value={filters.to}
            onChange={(e) => setFilters({ ...filters, to: e.target.value })}
          />
        </label>
      </div>
      <div className={styles.actions}>
        <button
          className="button"
          type="button"
          onClick={() => {
            setFilters(emptyFilters);
            setActiveAlert("");
          }}
        >
          إلغاء تصفية السجلات
        </button>
        {activeAlert && (
          <span>عرض {activeAlert} فقط؛ بقية الأدلة المختارة محفوظة.</span>
        )}
      </div>
      {filters.from && filters.to && filters.from > filters.to && (
        <p role="alert">بداية الفترة بعد نهايتها؛ صحح الوقت أو ألغِ التصفية.</p>
      )}
      <p className={styles.muted}>
        الاختيار يبقى عند البحث والتصفية. التفاصيل نصوص غير موثوقة تُعرض كما هي،
        ولا تُنفذ أو تتحول إلى روابط.
      </p>
      <div
        className={styles.tableScroll}
        role="region"
        aria-label="جدول سجلات SOC"
        tabIndex={0}
      >
        <table>
          <caption>
            سجلات 2026-11-10 · الترتيب حسب وقت الحدث، لا وقت وصوله
          </caption>
          <thead>
            <tr>
              <th scope="col">دليل</th>
              <th scope="col">الوقت UTC</th>
              <th scope="col">المصدر / النوع</th>
              <th scope="col">الجهاز / الحساب</th>
              <th scope="col">الحدث</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.id} data-selected={selected.includes(e.id)}>
                <td>
                  <label className={styles.pick}>
                    <input
                      type="checkbox"
                      aria-label={`اختيار ${e.id}`}
                      checked={selected.includes(e.id)}
                      onChange={() => toggle(e.id)}
                    />
                    <code>{e.id}</code>
                  </label>
                </td>
                <td>
                  <time dateTime={e.time} dir="ltr">
                    {e.time.slice(11, 19)}
                  </time>
                </td>
                <td>
                  {e.source}
                  <br />
                  <code>{e.type}</code>
                  {e.recordKind === "context" && (
                    <small>سياق تحقيق؛ ليس حدث جهاز جديدًا</small>
                  )}
                </td>
                <td>
                  <bdi>{e.host}</bdi>
                  <br />
                  <bdi>{e.account}</bdi>
                </td>
                <td>
                  <p>{e.summary}</p>
                  <button
                    className="button"
                    type="button"
                    onClick={() => setDetail(e.id)}
                  >
                    تفاصيل {e.id}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && (
          <p className={styles.empty}>
            لا سجلات مطابقة. جرّب تقليل عوامل التصفية؛ لم تُحذف الأدلة المختارة.
          </p>
        )}
      </div>
      {current && (
        <section
          className={styles.detail}
          aria-label={`تفاصيل السجل ${current.id}`}
        >
          <div className={styles.sectionHeading}>
            <h3>
              تفاصيل <bdi>{current.id}</bdi>
            </h3>
            <button
              type="button"
              className="button"
              onClick={() => setDetail(null)}
            >
              إغلاق التفاصيل
            </button>
          </div>
          <p>{current.summary}</p>
          <dl>
            <div>
              <dt>وقت الحدث UTC</dt>
              <dd>
                <bdi>{current.time}</bdi>
              </dd>
            </div>
            <div>
              <dt>مرجع السجل</dt>
              <dd>
                <code>burhan:soc-triage:v1/{current.id}</code>
              </dd>
            </div>
            {Object.entries(current.fields).map(([key, value]) => (
              <div key={key}>
                <dt>
                  <bdi>{key}</bdi>
                </dt>
                <dd>
                  <code>{value}</code>
                </dd>
              </div>
            ))}
          </dl>
          <p>سجلات أخرى على الجهاز نفسه، دون إثبات علاقة سببية تلقائيًا:</p>
          <div className={styles.actions}>
            {events
              .filter((e) => e.host === current.host && e.id !== current.id)
              .map((e) => (
                <button
                  type="button"
                  className="button"
                  key={e.id}
                  onClick={() => setDetail(e.id)}
                >
                  {e.id}
                </button>
              ))}
          </div>
        </section>
      )}
    </section>
  );
}
