"use client";
import { useState } from "react";
import { useAccount, CloudError } from "../account/auth-provider";
import { digestAudio, MAX_RECORDING_BYTES } from "@/lib/english-four/audio";
export function CertificateVerification({
  attemptId,
  audio,
  onVerified,
}: {
  attemptId: string;
  audio: boolean;
  onVerified: () => Promise<void>;
}) {
  const { user, api } = useAccount();
  const [consent, setConsent] = useState(false),
    [file, setFile] = useState<File | null>(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  async function verify() {
    if (!user || busy || (audio && (!consent || !file))) return;
    const owner = user.uid;
    let sessionId: string | undefined;
    setBusy(true);
    setMessage("جارٍ التحقق المعزول…");
    try {
      // Hash before transfer. The server independently binds and re-hashes the original.
      if (audio && file!.size > MAX_RECORDING_BYTES) throw Error("size");
      const localHash = audio ? await digestAudio(file!) : null;
      const started = (await api(
        "certificates/verification",
        {
          method: "POST",
          body: JSON.stringify({
            action: "start",
            attemptId,
            ...(audio ? { consent: true } : {}),
          }),
        },
        owner,
      )) as {
        verified: boolean;
        sessionId?: string;
        recording?: { sha256: string; bytes: number };
      };
      sessionId = started.sessionId;
      if (!started.verified) {
        if (
          !file ||
          !sessionId ||
          !started.recording ||
          started.recording.sha256 !== localHash ||
          started.recording.bytes !== file.size
        )
          throw Error("original-required");
        const size = 3 * 1024 * 1024;
        for (
          let offset = 0, index = 0;
          offset < file.size;
          offset += size, index++
        ) {
          setMessage(
            `جارٍ إرسال الجزء ${index + 1} من ${Math.ceil(file.size / size)}…`,
          );
          await api(
            `certificates/verification?sessionId=${encodeURIComponent(sessionId)}&index=${index}`,
            {
              method: "PUT",
              headers: { "Content-Type": "application/octet-stream" },
              body: file.slice(offset, offset + size),
            },
            owner,
          );
        }
        await api(
          "certificates/verification",
          {
            method: "POST",
            body: JSON.stringify({ action: "finish", sessionId }),
          },
          owner,
        );
      }
      setMessage("اكتمل التحقق. يمكنك إصدار شهادة الإتمام.");
      await onVerified();
    } catch (error) {
      if (sessionId)
        await api(
          "certificates/verification",
          {
            method: "POST",
            body: JSON.stringify({ action: "cancel", sessionId }),
          },
          owner,
        ).catch(() => {});
      setMessage(
        error instanceof CloudError &&
          [
            "verification-quota-paused",
            "verification-paused",
            "verification-busy",
          ].includes(error.code)
          ? "التحقق الجديد متوقف مؤقتًا بسبب الحصة المتاحة أو انشغال البيئة. حاول لاحقًا؛ بقية المنصة والشهادات الصادرة تعمل."
          : error instanceof Error && error.message === "original-required"
            ? "اختر ملف التسجيل الأصلي نفسه المحفوظ مع هذه المحاولة؛ لا تُقبل نسخة مختلفة."
            : "لم ينجح التحقق أو انتهت مهلته. راجع المتطلبات والملف الأصلي، ثم حدّث الحالة قبل إعادة المحاولة.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      {audio && (
        <>
          <p>
            اختر التسجيل الأصلي لهذه المحاولة (30–60 ثانية، حتى 10MB). يُرسل إلى
            بيئة Vercel مؤقتة لفكّه والتحقق من حجمه وبصمته ومدته، ثم تُحذف النسخة
            المؤقتة. لا يُحفظ في الحساب أو السجلات أو Snapshots. لا يثبت هوية
            المتحدث أو جودة النطق أو مستوى CEFR.
          </p>
          <label>
            ملف التسجيل الأصلي{" "}
            <input
              type="file"
              accept="audio/mpeg,audio/mp4,audio/wav,audio/webm,.mp3,.m4a,.wav,.webm"
              disabled={busy}
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setConsent(false);
              }}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={consent}
              disabled={busy}
              onChange={(e) => setConsent(e.target.checked)}
            />{" "}
            أوافق صراحة على إرسال هذا التسجيل مؤقتًا للتحقق من متطلبات الإتمام.
          </label>
        </>
      )}
      <button
        className="button"
        disabled={busy || (audio && (!consent || !file))}
        onClick={() => void verify()}
      >
        {busy
          ? "جارٍ التحقق…"
          : audio
            ? "إرسال التسجيل والتحقق"
            : "التحقق المعزول من التخطيط"}
      </button>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
