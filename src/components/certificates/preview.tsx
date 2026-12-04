"use client";
import Image from "next/image";
import { useState } from "react";
import { tracks } from "@/lib/tracks";
import { makeDemoCertificate } from "@/lib/certificates/model";
import styles from "./preview.module.css";
export function CertificatePreview() {
  const [name, setName] = useState("اسم المتقدم"),
    [track, setTrack] = useState<string>(tracks[3].name),
    [scope, setScope] = useState<"task" | "track">("track"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [ready, setReady] = useState(false);
  async function download() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const data = makeDemoCertificate(name, track, scope);
      const { createDemoCertificatePdf } =
        await import("@/lib/certificates/pdf");
      const blob = await createDemoCertificatePdf(data);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "BURHAN-DEMO-completion-2026-12-04.pdf";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 120000);
      setReady(true);
    } catch {
      setError(
        "تعذر تجهيز النموذج. تحقق من الاسم وتحميل الخط والشعار ثم أعد المحاولة.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className={styles.controls}>
        <label htmlFor="certificate-name">
          اسم توضيحي في هذا الملف فقط
          <input
            id="certificate-name"
            dir="auto"
            maxLength={200}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setReady(false);
            }}
          />
        </label>
        <label htmlFor="certificate-track">
          المسار في النموذج
          <select
            id="certificate-track"
            value={track}
            onChange={(e) => setTrack(e.target.value)}
          >
            {tracks.map((t) => (
              <option key={t.id}>{t.name}</option>
            ))}
          </select>
        </label>
        <label htmlFor="certificate-scope">
          نطاق النموذج
          <select
            id="certificate-scope"
            value={scope}
            onChange={(e) => setScope(e.target.value as "task" | "track")}
          >
            <option value="task">مهمة منفردة</option>
            <option value="track">مسار — مثال تصميم فقط</option>
          </select>
        </label>
        <button
          className="button primary"
          disabled={busy || !name.trim()}
          onClick={() => void download()}
        >
          {busy
            ? "جارٍ تجهيز النموذج…"
            : error
              ? "إعادة محاولة تنزيل النموذج"
              : "تنزيل نموذج PDF التوضيحي"}
        </button>
        <p role="status" aria-live="polite">
          {ready
            ? "تم تجهيز النموذج التوضيحي للتنزيل. لا توجد شهادة صادرة."
            : "لا يُحفظ الاسم ولا تُرفع أي بيانات. هذا النموذج متاح دون حساب."}
        </p>
        {error && <p role="alert">{error}</p>}
      </div>
      <div
        className={styles.paper}
        aria-label="معاينة تصميم الشهادة — نموذج توضيحي"
      >
        <div className={styles.watermark} aria-hidden />
        <Image
          src="/brand/burhan-on-dark.svg"
          width={90}
          height={108}
          alt="بُرهان"
        />
        <h2>{scope === "track" ? "شهادة إتمام المسار" : "شهادة إتمام مهمة"}</h2>
        <p>تشهد منصة بُرهان بأن</p>
        <strong className={styles.name} dir="auto">
          {name || "اسم المتقدم"}
        </strong>
        <p>
          {scope === "track"
            ? "قد أتم المهام العملية واستوفى شروط الإتمام في مسار"
            : "أتمّ المهمة العملية ضمن مسار"}
        </p>
        <h3>{track}</h3>
        <div className={styles.signoff}>
          <div>
            <Image
              src="/brand/founder-signature-white.png"
              width={1835}
              height={857}
              alt="التوقيع المؤسسي المعتمد"
            />
            <strong dir="ltr">Ammar Aikan</strong>
            <small>مؤسس منصة بُرهان</small>
            <small dir="ltr">Founder of BURHAN</small>
          </div>
          <div>
            <Image
              src="/brand/burhan-symbol.svg"
              width={80}
              height={80}
              alt="ختم منصة بُرهان"
            />
            <small>ختم منصة بُرهان</small>
          </div>
        </div>
        <p className={styles.disclaimer}>نموذج توضيحي غير صادر</p>
        <div className={styles.footer}>
          <span>تاريخ النموذج: 4 ديسمبر 2026</span>
          <span dir="ltr">DEMO-B13-20261204</span>
        </div>
      </div>
      <p className="muted">
        ملف A4 أفقي بنص قابل للتحديد وخط مضمن. تاريخ النموذج ومعرّفه ثابتان عند
        إعادة التنزيل. الشهادات الصادرة متاحة لصاحب الحساب في «شهاداتي» بعد تحقق
        الأهلية.
      </p>
    </>
  );
}
