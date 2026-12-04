"use client";
import { useEffect, useRef, useState } from "react";
import { useAccount } from "../account/auth-provider";
import {
  getRecording,
  putRecording,
  deleteRecording,
  inspectRecording,
} from "@/lib/english-four/audio";
import type { RecordingMetadata } from "@/lib/english-four/task";
import { AudioBlobPlayer } from "./audio-player";
import styles from "./four.module.css";
type Props = {
  attemptId: string;
  metadata: RecordingMetadata | null;
  onSaved?: (metadata: RecordingMetadata) => void;
};
export function RecordingPanel(props: Props) {
  const { user, loading } = useAccount();
  if (loading)
    return <p role="status">جارٍ تحديد جلسة الوصول إلى الصوت المحلي…</p>;
  return (
    <ScopedRecording
      key={(user?.uid ?? "guest") + props.attemptId}
      {...props}
      owner={user?.uid ?? null}
    />
  );
}
function ScopedRecording({
  attemptId,
  metadata,
  onSaved,
  owner,
}: Props & { owner: string | null }) {
  const [stored, setStored] = useState<Blob | null>(null),
    [pending, setPending] = useState<{
      blob: Blob;
      metadata: RecordingMetadata;
    } | null>(null);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [remove, setRemove] = useState(false),
    [message, setMessage] = useState("");
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    let active = true;
    if (metadata)
      void getRecording(owner, attemptId, metadata)
        .then((blob) => {
          if (active) setStored(blob);
        })
        .catch(() => {
          if (active)
            setError(
              "تعذر فتح التخزين الصوتي. بيانات التقرير النصية باقية؛ أعد المحاولة أو ارفع نسخة محلية جديدة.",
            );
        });
    return () => {
      active = false;
    };
  }, [owner, attemptId, metadata]);
  async function select(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError("");
    setPending(null);
    setMessage("");
    try {
      const checked = await inspectRecording(file);
      if (alive.current) setPending(checked);
    } catch (e) {
      if (alive.current)
        setError(e instanceof Error ? e.message : "تعذر التحقق من التسجيل.");
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  async function save() {
    if (!pending || !onSaved) return;
    setBusy(true);
    setError("");
    try {
      await putRecording(owner, attemptId, pending.metadata, pending.blob);
      if (!alive.current) return;
      onSaved(pending.metadata);
      setStored(pending.blob);
      setPending(null);
      setMessage(
        "حُفظ التسجيل محليًا فقط. النسخ الصوتية السابقة لم تُحذف تلقائيًا.",
      );
    } catch (e) {
      if (alive.current)
        setError(
          e instanceof Error
            ? e.message
            : "فشل حفظ الصوت؛ المراحل النصية باقية.",
        );
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  async function removeFile() {
    if (!metadata) return;
    setBusy(true);
    setError("");
    try {
      await deleteRecording(owner, attemptId, metadata);
      if (alive.current) {
        setStored(null);
        setRemove(false);
        setMessage(
          "حُذف هذا الملف من الجهاز فقط. بقيت المحاولة النصية وبياناتها الوصفية.",
        );
      }
    } catch (e) {
      if (alive.current)
        setError(e instanceof Error ? e.message : "تعذر حذف الملف.");
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  return (
    <section className={styles.panel} aria-label="Speaking recording">
      <h3>Speaking — التسجيل المحلي</h3>
      <p>
        30–60 ثانية، حتى 10MB. الصيغ: MP3، M4A صوتي، WAV، WebM صوتي حين يدعمها
        متصفحك. نتحقق من المحتوى والمدة وإمكان فك الصوت؛ لا يكفي امتداد الاسم.
      </p>
      <p>
        سجّل باستخدام تطبيق التسجيل في هاتفك أو حاسوبك، واحفظ الملف ثم اختره هنا.
        لا تسجيل مباشر ولا تقييم آلي للنطق أو الطلاقة.
      </p>
      <p className={styles.notice}>
        الملف في IndexedDB على هذا المتصفح فقط، ولا يُرفع إلى الحساب أو Firestore
        أو التقرير JSON. قد تُحذف بيانات المتصفح أو تنفد المساحة؛ احتفظ بنسختك
        الأصلية. تغيير الجهاز أو الحساب أو الانتقال بين الزائر والحساب قد يجعل
        الملف غير متاح؛ لا يُنقل تلقائيًا بين الجلسات. يتاح في قسم الشهادة إرسال
        النسخة الأصلية مؤقتًا للتحقق بعد موافقتك الصريحة.
      </p>
      {metadata && (
        <dl>
          <dt>الحالة المسجلة</dt>
          <dd>ملف صرّح المرشح بحفظه محليًا؛ المراجعة البشرية معلقة</dd>
          <dt>المدة</dt>
          <dd>{metadata.duration.toFixed(2)} ثانية</dd>
          <dt>الصيغة والحجم</dt>
          <dd>
            {metadata.format.toUpperCase()} ·{" "}
            {metadata.bytes.toLocaleString("en")} bytes
          </dd>
        </dl>
      )}
      {stored ? (
        <AudioBlobPlayer blob={stored} label="تشغيل التسجيل المحلي" />
      ) : (
        <p role="status">
          {metadata
            ? "التسجيل غير متاح محليًا لهذه الجلسة؛ لا يوجد صوت في النسخة السحابية. قد يكون على جهاز أو حساب آخر أو حُذف من المتصفح."
            : "لم يُحفظ تسجيل بعد."}
        </p>
      )}
      {onSaved && (
        <>
          <label className={styles.field}>
            <strong lang="en">Upload your recording</strong>
            <input
              aria-label="Upload your recording"
              type="file"
              accept=".mp3,.m4a,.wav,.webm,audio/mpeg,audio/mp4,audio/wav,audio/webm"
              disabled={busy}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                void select(file);
              }}
            />
          </label>
          {pending && (
            <div className={styles.panel}>
              <p>
                نسخة مرشحة: {pending.metadata.duration.toFixed(2)} ثانية ·{" "}
                {pending.metadata.format.toUpperCase()}. شغّلها للمراجعة قبل
                حفظها.
              </p>
              <AudioBlobPlayer
                blob={pending.blob}
                label="معاينة التسجيل قبل الحفظ"
              />
              <button
                className="button primary"
                disabled={busy}
                onClick={() => void save()}
              >
                {metadata
                  ? "أوافق على استبدال مرجع التسجيل المحلي"
                  : "أوافق على حفظ التسجيل محليًا"}
              </button>
              <button
                className="button"
                disabled={busy}
                onClick={() => setPending(null)}
              >
                إلغاء اختيار الملف
              </button>
            </div>
          )}
          {stored && !remove && (
            <button
              className="button"
              disabled={busy}
              onClick={() => setRemove(true)}
            >
              حذف التسجيل من هذا الجهاز
            </button>
          )}
          {remove && (
            <div>
              <p>حذف هذا الملف المحلي فقط؟ لن تُحذف المحاولة أو مراحلها.</p>
              <button
                className="button"
                disabled={busy}
                onClick={() => void removeFile()}
              >
                تأكيد حذف التسجيل المحلي
              </button>
              <button className="button" onClick={() => setRemove(false)}>
                إلغاء الحذف المحلي
              </button>
            </div>
          )}
        </>
      )}
      {busy && <p role="status">جارٍ التحقق أو الحفظ…</p>}
      {message && <p role="status">{message}</p>}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </section>
  );
}
