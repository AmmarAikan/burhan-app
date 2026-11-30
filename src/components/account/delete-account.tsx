"use client";
import { useEffect, useState } from "react";
import { CloudError, useAccount } from "./auth-provider";
import styles from "./account.module.css";

const confirmation = "حذف حسابي نهائيًا";
export function DeleteAccount() {
  const { api, reauthenticate, finishDeletion, user, deletionPending } =
    useAccount();
  const [opened, setOpened] = useState(false),
    [text, setText] = useState(""),
    [consent, setConsent] = useState(false),
    [busy, setBusy] = useState(false),
    [started, setStarted] = useState(deletionPending),
    [failure, setFailure] = useState("");
  useEffect(() => {
    let active = true;
    void api("deletion")
      .then(async (result) => {
        if (!active) return;
        const status = (result as { status: string }).status;
        if (status === "deleted") await finishDeletion();
        if (status === "pending") {
          setStarted(true);
          setOpened(true);
        }
      })
      .catch(() => {
        if (active)
          setFailure(
            "تعذر التحقق من حالة حذف الحساب. يمكنك إعادة المحاولة بأمان.",
          );
      });
    return () => {
      active = false;
    };
    // This component remounts for each UID. Never starts deletion on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  async function remove() {
    if (busy || !consent || text !== confirmation) return;
    setBusy(true);
    setFailure("");
    try {
      // Initial deletion always opens Google's reauthentication UI. A retry may
      // use the same fresh token to recover even if Auth deletion already ran.
      if (!started) await reauthenticate();
      setStarted(true);
      for (let batch = 0; batch < 25; batch++) {
        let result: { status: string };
        try {
          result = (await api("deletion", {
            method: "DELETE",
            body: JSON.stringify({ confirmation }),
          })) as { status: string };
        } catch (error) {
          if (
            error instanceof CloudError &&
            error.code === "reauthentication-required"
          ) {
            await reauthenticate();
            continue;
          }
          throw error;
        }
        if (result.status === "deleted") {
          await finishDeletion();
          return;
        }
        if (result.status !== "pending") throw new Error();
      }
      setFailure(
        "حُذف جزء من البيانات. اضغط استكمال حذف الحساب لإتمام الدفعات المتبقية.",
      );
    } catch {
      setFailure(
        "لم يُؤكد اكتمال الحذف. إذا بدأ فالحفظ السحابي موقوف؛ اضغط استكمال حذف الحساب. عند انتهاء الجلسة سجّل الدخول للحساب نفسه ثم استكمل. بيانات الجهاز باقية.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={styles.panel} aria-label="حذف الحساب بالكامل">
      <h2>حذف الحساب بالكامل</h2>
      <p>
        الحذف نهائي ويشمل كل محاولات الحساب وتقاريرها وملفه وهويته. تبقى محاولات
        هذا الجهاز والنسخ التي نزّلتها. يُطلب تأكيد هويتك عبر Google قبل بدء
        الحذف.
      </p>
      {!opened ? (
        <button
          type="button"
          className="button"
          onClick={() => setOpened(true)}
        >
          مراجعة حذف الحساب
        </button>
      ) : (
        <>
          <p>
            الحساب المستهدف: <bdi>{user?.email}</bdi>. بعد بدء الحذف لا يمكن
            التراجع؛ يمكن استكماله إذا انقطع الاتصال.
          </p>
          <div className={styles.field}>
            <label htmlFor="delete-confirmation">اكتب: {confirmation}</label>
            <input
              id="delete-confirmation"
              value={text}
              disabled={busy}
              autoComplete="off"
              onChange={(e) => setText(e.target.value)}
            />
          </div>
          <label>
            <input
              type="checkbox"
              checked={consent}
              disabled={busy}
              onChange={(e) => setConsent(e.target.checked)}
            />{" "}
            أفهم أن حذف الحساب السحابي نهائي وأوافق عليه
          </label>
          <div className={styles.actions}>
            <button
              type="button"
              className="button"
              disabled={busy || !consent || text !== confirmation}
              onClick={() => void remove()}
            >
              {busy
                ? "جارٍ حذف الحساب…"
                : started
                  ? "استكمال حذف الحساب"
                  : "تأكيد هويتي وحذف حسابي نهائيًا"}
            </button>
            {!started && (
              <button
                type="button"
                className="button"
                disabled={busy}
                onClick={() => {
                  setOpened(false);
                  setText("");
                  setConsent(false);
                }}
              >
                إلغاء حذف الحساب
              </button>
            )}
          </div>
        </>
      )}
      {failure && (
        <p role="alert" className={styles.error}>
          {failure}
        </p>
      )}
    </section>
  );
}
