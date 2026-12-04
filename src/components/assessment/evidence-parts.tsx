"use client";
import { CertificateStatus } from "../certificates/status";
import { PdfActions } from "./pdf-actions";
import type {
  AssessmentAttempt,
  buildEvidenceReport,
} from "@/lib/assessment/attempt";

const eventNames = {
  started: "بدء المحاولة",
  "initial-submitted": "تثبيت النسخة الأولى",
  "event-revealed": "إظهار المستجد",
  "revised-submitted": "تثبيت النسخة المعدّلة",
};
export function ReportDownload({
  report,
  filename,
}: {
  report: object;
  filename: string;
}) {
  const r = report as {
    report?: object;
    trackId?: string;
    attemptId?: string;
    attempt?: { id?: string };
    writing?: { trackId?: string };
  };
  const body = (r.report ?? r) as typeof r;
  const certificateTrack = body.trackId ?? body.writing?.trackId;
  const certificateAttempt =
    body.attemptId ??
    body.attempt?.id ??
    filename.match(
      /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i,
    )?.[0];
  function download() {
    const url = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            {
              ...report,
              notice:
                "أدلة قابلة للتعديل من محاولة غير مراقبة؛ ليست شهادة كفاءة ولا قرار توظيف.",
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div className="report-controls">
      <div className="export-actions">
        <button type="button" className="button" onClick={download}>
          تنزيل تقرير JSON
        </button>
        <PdfActions report={report} filename={filename} />
      </div>
      <CertificateStatus
        compact
        trackId={certificateTrack}
        attemptId={certificateAttempt}
      />
    </div>
  );
}
export function AttemptHistory({
  events,
  referenceClass,
}: {
  events: AssessmentAttempt["attemptHistory"];
  referenceClass: string;
}) {
  return (
    <>
      <h3>سجل المحاولة</h3>
      <ol>
        {events.map((event, i) => (
          <li key={i}>
            {eventNames[event.type]} —{" "}
            <time dateTime={event.at}>
              {new Date(event.at).toLocaleString("ar-SA", {
                timeZone: "Asia/Riyadh",
              })}
            </time>
            <small className={referenceClass} dir="ltr">
              {event.reference}
            </small>
          </li>
        ))}
      </ol>
    </>
  );
}
export function EvidenceDiff({
  differences,
  styles,
  fieldLabels = {},
  description = "السطر المضاف يبدأ بعلامة + والمحذوف بعلامة −. المصدران الكاملان متاحان أعلاه.",
}: {
  differences: ReturnType<typeof buildEvidenceReport>["differences"];
  styles: Record<string, string>;
  fieldLabels?: Record<string, string>;
  description?: string;
}) {
  if (!differences.length) return null;
  return (
    <section aria-labelledby="diff-title">
      <h3 id="diff-title">الفروق بين النسختين</h3>
      <p className={styles.note}>{description}</p>
      {differences.map(({ file, lines }) => (
        <details key={file} open>
          <summary>
            {fieldLabels[file] ?? file.toUpperCase()}:{" "}
            {lines.filter((l) => l.kind === "added").length} مضاف،{" "}
            {lines.filter((l) => l.kind === "removed").length} محذوف
          </summary>
          <pre
            dir="ltr"
            data-testid={`diff-${file}`}
            tabIndex={0}
            role="region"
            aria-label={`فروق ${fieldLabels[file] ?? file.toUpperCase()}`}
          >
            {lines.map((line, i) => (
              <span
                key={i}
                className={
                  line.kind === "added"
                    ? styles.added
                    : line.kind === "removed"
                      ? styles.removed
                      : undefined
                }
              >
                {line.kind === "added"
                  ? "+ "
                  : line.kind === "removed"
                    ? "− "
                    : "  "}
                {line.text}
                {"\n"}
              </span>
            ))}
          </pre>
        </details>
      ))}
    </section>
  );
}
