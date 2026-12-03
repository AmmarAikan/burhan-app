"use client";
import { useState } from "react";
export function PdfActions({
  report,
  filename,
}: {
  report: object;
  filename: string;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [participant, setParticipant] = useState("");
  async function exportPdf(print = false) {
    if (busy) return;
    const tab = print ? window.open("about:blank", "_blank") : null;
    if (print && !tab) {
      setError("اسمح بفتح نافذة التقرير للطباعة، أو نزّل ملف PDF ثم اطبعه.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { createReportPdf } = await import("@/lib/assessment/pdf-export");
      const blob = await createReportPdf(
        report,
        filename,
        participant.trim() || undefined,
        print,
      );
      const url = URL.createObjectURL(blob);
      if (tab) tab.location.replace(url);
      else {
        const a = document.createElement("a");
        a.href = url;
        a.download =
          filename.replace(/\.json$/i, "") +
          "-" +
          new Date().toISOString().slice(0, 10) +
          ".pdf";
        a.click();
      }
      // Give native PDF viewers enough time to load/print the local object URL.
      setTimeout(() => URL.revokeObjectURL(url), 120_000);
    } catch {
      tab?.close();
      setError(
        "تعذر إنشاء PDF. تحقق من تحميل الخط والشعار والاتصال بالموقع، ثم أعد المحاولة. تقرير JSON والبيانات الأصلية باقية.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        type="button"
        className="button"
        disabled={busy}
        onClick={() => void exportPdf()}
      >
        {busy ? "جارٍ تجهيز PDF…" : "تنزيل PDF"}
      </button>
      <button
        type="button"
        className="button"
        disabled={busy}
        onClick={() => void exportPdf(true)}
      >
        طباعة التقرير
      </button>
      <details>
        <summary>اسم اختياري في PDF</summary>
        <label>
          الاسم الذي تريد تضمينه{" "}
          <input
            value={participant}
            maxLength={100}
            onChange={(e) => setParticipant(e.target.value)}
          />
        </label>
        <small>
          يُستخدم في هذا التصدير فقط؛ لا يثبت الهوية ولا يغيّر الحساب.
        </small>
      </details>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
