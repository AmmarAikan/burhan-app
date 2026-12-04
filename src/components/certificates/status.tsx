"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Award } from "lucide-react";
import { useAccount, CloudError } from "../account/auth-provider";
import {
  certificateViewSchema,
  type CertificateView,
} from "@/lib/certificates/model";
import { canonicalTrack, type Eligibility } from "@/lib/certificates/policy";
import { CertificateVerification } from "./verification";
type State = {
  owner: string;
  items: CertificateView[];
  eligibility: Eligibility[];
};
export function CertificateStatus({
  compact = false,
  trackId,
  attemptId,
}: {
  compact?: boolean;
  trackId?: string;
  attemptId?: string;
}) {
  const { user, loading, api, login, deletionPending } = useAccount();
  const [open, setOpen] = useState(!compact),
    [state, setState] = useState<State | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const uid = user?.uid;
  async function refresh() {
    if (!uid) return;
    try {
      const result = (await api(
        "certificates" +
          (attemptId ? "?attemptId=" + encodeURIComponent(attemptId) : ""),
      )) as Omit<State, "owner">;
      setState({
        owner: uid,
        items: result.items.map((x) => certificateViewSchema.parse(x)),
        eligibility: result.eligibility,
      });
    } catch {
      setError("تعذر تحميل حالة الشهادات. أعد المحاولة.");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!open || !uid || deletionPending) return;
    let active = true;
    void api(
      "certificates" +
        (attemptId ? "?attemptId=" + encodeURIComponent(attemptId) : ""),
    )
      .then((value) => {
        const result = value as Omit<State, "owner">;
        const items = result.items.map((x) => certificateViewSchema.parse(x));
        if (active)
          setState({ owner: uid, items, eligibility: result.eligibility });
      })
      .catch(() => {
        if (active) setError("تعذر تحميل حالة الشهادات. أعد المحاولة.");
      });
    return () => {
      active = false;
    };
    // Account API rejects responses after an owner change. Read only on owner/context/open changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, open, attemptId, deletionPending]);
  const current = state?.owner === uid ? state : null;
  async function download(c: CertificateView) {
    const { createIssuedCertificatePdf } =
      await import("@/lib/certificates/pdf");
    const blob = await createIssuedCertificatePdf(c),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = `BURHAN-${c.id}.pdf`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  async function issue(row: Eligibility) {
    if (!row.attemptId) return;
    setBusy(true);
    setError("");
    try {
      const result = (await api("certificates", {
        method: "POST",
        body: JSON.stringify({
          trackId: row.trackId,
          attemptId: row.attemptId,
        }),
      })) as { certificate: CertificateView };
      const c = certificateViewSchema.parse(result.certificate);
      setState((s) =>
        s && s.owner === uid
          ? {
              ...s,
              items: [...s.items.filter((i) => i.id !== c.id), c],
              eligibility: s.eligibility.map((e) =>
                e.trackId === c.trackId
                  ? {
                      ...e,
                      status: "issued",
                      reason: "صدرت شهادة إتمام المسار.",
                    }
                  : e,
              ),
            }
          : s,
      );
      await download(c);
    } catch (e) {
      setError(
        e instanceof CloudError && e.code === "profile-name-required"
          ? "حدّث اسم حسابك ثم حدّث الملف الشخصي قبل الإصدار."
          : "تعذر الإصدار أو التنزيل. حدّث الحالة؛ إن صدرت الشهادة يمكنك إعادة تنزيلها دون إصدار جديد.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function redownload(id: string) {
    setBusy(true);
    setError("");
    try {
      const result = (await api(
        "certificates?id=" + encodeURIComponent(id),
      )) as { certificate: CertificateView };
      await download(certificateViewSchema.parse(result.certificate));
    } catch {
      setError("تعذر تنزيل الشهادة. أعد المحاولة.");
    } finally {
      setBusy(false);
    }
  }
  const content = (
    <section className="certificate-status" aria-label="شهادات الإتمام">
      <Award size={24} aria-hidden />
      <h2>شهاداتي</h2>
      {loading ? (
        <p>جارٍ استعادة الحساب…</p>
      ) : !user ? (
        <>
          <p>
            سجّل الدخول واحفظ المحاولة في حسابك بموافقتك للتحقق من أهلية الشهادة.
            لا تُرفع محاولات هذا الجهاز تلقائيًا.
          </p>
          <button className="button" onClick={() => void login()}>
            تسجيل الدخول
          </button>
        </>
      ) : deletionPending ? (
        <p>الحساب قيد الحذف؛ الإصدار غير متاح.</p>
      ) : (
        <>
          <button
            className="button"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              setError("");
              void refresh();
            }}
          >
            {busy ? "جارٍ التحقق…" : "تحديث حالة الشهادات"}
          </button>
          {current?.eligibility
            .filter((e) => !trackId || e.trackId === canonicalTrack(trackId))
            .map((row) => {
              const issued = current.items.find(
                (c) => c.trackId === row.trackId,
              );
              return (
                <article className="certificate-entry" key={row.trackId}>
                  <h3>{row.trackName}</h3>
                  <p>{row.reason}</p>
                  {issued ? (
                    <>
                      <p dir="auto">
                        اسم المستفيد: {issued.displayNameSnapshot}
                      </p>
                      <p>
                        تاريخ الإصدار:{" "}
                        <time dateTime={issued.issuedAt}>
                          {new Date(issued.issuedAt).toLocaleDateString(
                            "ar-SA",
                            { timeZone: "Asia/Riyadh", calendar: "gregory" },
                          )}
                        </time>
                      </p>
                      <p>
                        معرّف الشهادة: <bdi>{issued.id}</bdi>
                      </p>
                      <button
                        className="button primary"
                        disabled={busy}
                        onClick={() => void redownload(issued.id)}
                      >
                        تنزيل شهادة الإتمام
                      </button>
                    </>
                  ) : row.status === "verification" && row.attemptId ? (
                    <CertificateVerification
                      key={`${uid}:${row.attemptId}`}
                      attemptId={row.attemptId}
                      audio={row.trackId === "professional-english"}
                      onVerified={refresh}
                    />
                  ) : row.status === "eligible" ? (
                    <button
                      className="button primary"
                      disabled={busy}
                      onClick={() => void issue(row)}
                    >
                      إصدار شهادة الإتمام وتنزيلها
                    </button>
                  ) : (
                    <Link className="text-link" href={row.href}>
                      فتح مهمة المسار
                    </Link>
                  )}
                </article>
              );
            })}
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <Link className="text-link" href="/certificates/preview">
        معاينة نموذج توضيحي غير صادر
      </Link>
    </section>
  );
  return compact ? (
    <details
      className="certificate-summary"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>شهادة إتمام المسار</summary>
      {open && content}
    </details>
  ) : (
    content
  );
}
