"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAccount, CloudError } from "./auth-provider";
import { redirectAvailable, isLocalEmulator } from "@/lib/firebase/client";
import {
  adapters,
  kindSchema,
  recordSchema,
  profilePreference,
  type CloudRecord,
  type CloudSummary,
} from "@/lib/cloud/codec";
import {
  scanLocal,
  restoreLocal,
  type LocalCandidate,
} from "@/lib/cloud/local";
import { SavedReport } from "./saved-report";
import { DeleteAccount } from "./delete-account";
import { Achievements } from "./achievements";
import { useLocalActivity } from "../assessment/local-activity";
import styles from "./account.module.css";
export function Dashboard() {
  const account = useAccount();
  return (
    <main id="main" className={"page-width " + styles.page}>
      <header className={styles.header}>
        <p>بُرهان · حسابك ومساحة عملك</p>
        <h1>إنجازاتي — My Achievements</h1>
        <p>
          جرّب المسارات كزائر، أو اختر حفظ محاولاتك لحسابك واستكمالها بين
          الأجهزة. لا تُنقل محاولات الجهاز تلقائيًا.
        </p>
        <Link href="/tracks" className="text-link">
          استكشف المسارات
        </Link>
      </header>
      <details
        id={!account.user ? "account-settings" : undefined}
        className={styles.panel}
        aria-label="خصوصية الحساب"
      >
        <summary>الخصوصية والحفظ: ما الذي يُحفظ؟</summary>
        <p>
          وضع الزائر يحفظ على جهازك فقط، مع تنزيل JSON. بعد تسجيل الدخول يُنشأ
          ملف باسمك وبريدك وصورتك إن توفرت، ويمكنك رفع محاولات تختارها بعد
          مراجعة محتواها.
        </p>
        <p>
          البيانات اصطناعية؛ تجنب إدخال معلومات شخصية في المهمة. لا تُشارك بيانات
          الحساب أو المحاولات مع شركة تلقائيًا، والتقارير ليست شهادات معتمدة.
        </p>
      </details>
      {account.loading ? (
        <p role="status">جارٍ استعادة جلسة الحساب…</p>
      ) : !account.configured ? (
        <section className={styles.panel}>
          <h2>وضع الزائر متاح</h2>
          <p>
            تسجيل Google والحفظ السحابي غير مهيأين لهذا النشر. يمكنك استخدام
            المسارات والحفظ المحلي وتنزيل التقارير.
          </p>
          <Link className="button primary" href="/tracks">
            ابدأ كزائر
          </Link>
        </section>
      ) : !account.user ? (
        <section className={styles.panel}>
          <h2>سجّل الدخول عند رغبتك بالحفظ</h2>
          <div className={styles.actions}>
            <button
              className="button primary"
              type="button"
              disabled={account.busy}
              onClick={() => void account.login()}
            >
              {account.busy ? "جارٍ تسجيل الدخول…" : "المتابعة باستخدام Google"}
            </button>
            {redirectAvailable() && (
              <button
                className="button"
                type="button"
                disabled={account.busy}
                onClick={() => void account.login(true)}
              >
                المتابعة بتحويل الصفحة
              </button>
            )}
          </div>
          <p className={styles.note}>
            إذا حُجبت النافذة المنبثقة، اسمح بها ثم أعد المحاولة. التحويل لا يتاح
            إلا بعد إعداد نطاق المصادقة المطابق.
          </p>
        </section>
      ) : (
        <div key={account.user.uid}>
          {!account.deletionPending && <SignedDashboard />}
          <DeleteAccount />
        </div>
      )}
      {!account.loading && !account.user && <Achievements />}
      {account.error && (
        <p className={styles.error} role="alert">
          {account.error}
        </p>
      )}
      {account.notice && (
        <p role="status" className={styles.success}>
          {account.notice}
        </p>
      )}
    </main>
  );
}
function SignedDashboard() {
  const { user, profile, api, logout, reloadProfile } = useAccount();
  const {
    cloud: items,
    cursor,
    cloudLoading: listLoading,
    cloudError,
    refreshCloud: refresh,
  } = useLocalActivity();
  const [local, setLocal] = useState<LocalCandidate[]>([]),
    [invalid, setInvalid] = useState<string[]>([]);
  const [selected, setSelected] = useState<LocalCandidate | null>(null),
    [conflict, setConflict] = useState<CloudRecord | null>(null),
    [opened, setOpened] = useState<CloudRecord | null>(null);
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [failure, setFailure] = useState(""),
    [confirmRestore, setConfirmRestore] = useState(false),
    [deleting, setDeleting] = useState<CloudSummary | null>(null);
  const [query, setQuery] = useState("");
  const [stateFilter, setStateFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const visibleItems = items
    .filter(
      (i) =>
        (stateFilter === "all" || i.state === stateFilter) &&
        `${adapters[i.kind].title} ${i.id}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .toSorted((a, b) =>
      sort === "oldest"
        ? a.updatedAt.localeCompare(b.updatedAt)
        : b.updatedAt.localeCompare(a.updatedAt),
    );
  useEffect(() => {
    if (opened)
      document
        .getElementById("opened-attempt")
        ?.scrollIntoView({ block: "start" });
  }, [opened]);
  async function refreshLocal() {
    const data = await scanLocal();
    const preferred = kindSchema.safeParse(
      new URLSearchParams(location.search).get("local"),
    );
    setLocal(
      preferred.success
        ? data.candidates.filter((c) => c.kind === preferred.data)
        : data.candidates,
    );
    setInvalid(data.invalid.map((k) => adapters[k].title));
  }
  useEffect(() => {
    let active = true;
    void scanLocal()
      .then((data) => {
        if (!active) return;
        const preferred = kindSchema.safeParse(
          new URLSearchParams(location.search).get("local"),
        );
        setLocal(
          preferred.success
            ? data.candidates.filter((c) => c.kind === preferred.data)
            : data.candidates,
        );
        setInvalid(data.invalid.map((k) => adapters[k].title));
      })
      .catch(() => {
        if (active)
          setFailure(
            "تعذر تحميل المحاولات. تحقق من إعداد Firebase والخادم وقواعد الأمان، ثم أعد المحاولة.",
          );
      });
    return () => {
      active = false;
    };
    // The component remounts for each UID; no attempt upload is performed here.
  }, []);
  async function action(run: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setFailure("");
    setMessage("");
    try {
      await run();
    } catch (e) {
      setFailure(
        e instanceof CloudError && e.status === 409
          ? "تغيرت النسخة السحابية. أعد فتحها ومراجعة التعارض قبل المتابعة."
          : "لم تكتمل العملية. بيانات جهازك باقية؛ تحقق من الاتصال أو إعداد الحساب وأعد المحاولة.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function save(revision = 0) {
    if (!selected) return;
    try {
      const result = (await api("attempts", {
        method: "POST",
        body: JSON.stringify({
          id: selected.id,
          kind: selected.kind,
          payload: selected.payload,
          expectedRevision: revision,
        }),
      })) as { record: CloudRecord; unchanged: boolean };
      recordSchema.parse(result.record);
      setMessage(
        result.unchanged
          ? "هذه النسخة محفوظة بالفعل؛ لم تُنشأ نسخة مكررة."
          : "حُفظت المحاولة لحسابك، وبقيت النسخة المحلية.",
      );
      setSelected(null);
      setConflict(null);
      await refresh();
    } catch (e) {
      if (e instanceof CloudError && e.status === 409) {
        const data = (await api("attempts/" + selected.id)) as {
          record: CloudRecord;
        };
        setConflict(recordSchema.parse(data.record));
        setMessage(
          "توجد نسخة مختلفة للحساب. راجع النسختين أدناه؛ لا استبدال دون موافقتك.",
        );
      } else throw e;
    }
  }
  if (!user) return null;
  function openItem(item: CloudSummary) {
    void action(async () => {
      const data = (await api("attempts/" + item.id)) as {
        record: CloudRecord;
      };
      setOpened(recordSchema.parse(data.record));
      setConfirmRestore(false);
    });
  }
  return (
    <>
      <Achievements
        cloud={items}
        more={!!cursor}
        opened={opened}
        onOpen={openItem}
        cloudLoading={listLoading}
      />
      <section
        id="account-settings"
        className={styles.panel}
        aria-label="الملف الشخصي"
      >
        <h2>{user.displayName || "حسابك"}</h2>
        <p>
          <bdi>{user.email}</bdi>
        </p>
        <p className={styles.note}>
          معرّف الحساب: <bdi>{user.uid}</bdi>
        </p>
        {isLocalEmulator() && (
          <p className={styles.note}>
            جلسة اختبار محلية عبر Firebase Emulator؛ لا تثبت تسجيل Google
            الحقيقي.
          </p>
        )}
        {profile ? (
          <>
            <p>
              أُنشئ الملف:{" "}
              {new Date(profile.createdAt).toLocaleDateString("ar-SA")}
            </p>
            <div className={styles.field}>
              <label htmlFor="preference">
                نوع الاستخدام المفضل (ليس صلاحية وصول)
              </label>
              <select
                id="preference"
                value={profile.preference}
                disabled={busy}
                onChange={(e) =>
                  void action(async () => {
                    await api("profile", {
                      method: "PATCH",
                      body: JSON.stringify({
                        preference: profilePreference.parse(e.target.value),
                      }),
                    });
                    await reloadProfile();
                    setMessage(
                      "حُفظ التفضيل؛ لا يمنح هذا الاختيار صلاحية الوصول لبيانات الآخرين.",
                    );
                  })
                }
              >
                <option value="candidate">مرشح</option>
                <option value="learner">طالب أو متعلم</option>
                <option value="company-representative">ممثل شركة</option>
              </select>
            </div>
          </>
        ) : (
          <p role="status">
            الملف السحابي غير جاهز؛ لن تتاح عمليات الحفظ قبل اكتمال إعداد
            الخادم.
          </p>
        )}
        <div className={styles.actions}>
          <button
            type="button"
            className="button"
            onClick={() => void logout()}
          >
            تسجيل الخروج
          </button>
          <button
            type="button"
            className="button"
            disabled={busy}
            onClick={() =>
              void action(async () => {
                await reloadProfile();
                await refresh();
                await refreshLocal();
              })
            }
          >
            إعادة تحميل الحساب والمحاولات
          </button>
        </div>
        <p className={styles.note}>
          الحفظ والاستعادة اختياريان. حذف الحسابات مؤجل وغير متاح؛ إدارة
          المحاولات المحفوظة تبقى وفق الآلية الحالية.
        </p>
      </section>
      <section className={styles.panel} aria-label="نقل محاولات الجهاز">
        <h2>لديك محاولات محفوظة على هذا الجهاز. هل تريد نقلها إلى حسابك؟</h2>
        <p>
          اختر محاولة، وراجع المخرجات والتبريرات والبيانات التي سترفعها قبل
          التأكيد. النقل ينسخ البيانات ويحتفظ بالمصدر المحلي.
        </p>
        {invalid.length > 0 && (
          <p role="alert" className={styles.error}>
            تعذر قبول بعض البيانات المحلية بسبب المخطط أو الإصدار أو الحجم:{" "}
            {invalid.join("، ")}. لم تُحذف ولن تُرفع.
          </p>
        )}
        {local.length === 0 ? (
          <p>
            لا محاولات محلية صالحة معروضة. يمكنك بدء مهمة من المسارات أو إعادة
            فحص الجهاز.
          </p>
        ) : (
          <div className={styles.cards}>
            {local.map((c) => (
              <article key={c.kind}>
                <h3>{adapters[c.kind].title}</h3>
                <p>
                  {c.bytes} بايت · نسخة كاملة من المخرجات والتبريرات والفحوص
                  والسجل
                </p>
                <button
                  className="button"
                  type="button"
                  disabled={busy || !profile}
                  onClick={() => {
                    setSelected(c);
                    setConflict(null);
                    setMessage("");
                  }}
                >
                  مراجعة حفظ: {adapters[c.kind].title}
                </button>
              </article>
            ))}
          </div>
        )}
        <div className={styles.actions}>
          <button
            className="button"
            type="button"
            disabled={busy}
            onClick={() => {
              setLocal([]);
              setSelected(null);
              setConflict(null);
            }}
          >
            تخطي النقل
          </button>
          <button
            className="button"
            type="button"
            disabled={busy}
            onClick={() => void action(refreshLocal)}
          >
            فحص محاولات الجهاز
          </button>
        </div>
        <p className={styles.note}>
          التسويق الكلاسيكي لا يملك معرّف محاولة أصليًا؛ يُحفظ كل محتوى مختلف كلقطة
          مستقلة دون اختراع تحويل أو استبدال سجل قديم.
        </p>
        {selected && (
          <section aria-label="مراجعة البيانات قبل النقل">
            <h3>ما سيُنقل إلى حساب {user.email || user.displayName}</h3>
            <p>
              {adapters[selected.kind].title} · <bdi>{selected.id}</bdi>
            </p>
            <details open>
              <summary>محتوى المحاولة المحلية</summary>
              <pre dir="auto" className={styles.preview}>
                {JSON.stringify(selected.payload, null, 2)}
              </pre>
            </details>
            {conflict && (
              <div className={styles.error}>
                <h3>تعارض مع نسخة سحابية</h3>
                <p>
                  الإصدار {conflict.revision} · آخر حفظ {conflict.updatedAt}
                </p>
                <details>
                  <summary>محتوى النسخة السحابية للمقارنة</summary>
                  <pre dir="auto" className={styles.preview}>
                    {JSON.stringify(JSON.parse(conflict.payloadJson), null, 2)}
                  </pre>
                </details>
              </div>
            )}
            <p>
              بتأكيد الحفظ توافق على رفع هذه البيانات فقط إلى مساحة حسابك
              الخاصة. لا مشاركة مع شركة ولا إرسال إلى Gemini.
            </p>
            <div className={styles.actions}>
              <button
                className="button primary"
                type="button"
                disabled={busy || !profile}
                onClick={() => void action(() => save(conflict?.revision ?? 0))}
              >
                {busy
                  ? "جارٍ الحفظ…"
                  : conflict
                    ? "أوافق على تحديث النسخة السحابية بعد المراجعة"
                    : "أوافق على رفع هذه المحاولة"}
              </button>
              <button
                className="button"
                type="button"
                disabled={busy}
                onClick={() => {
                  setSelected(null);
                  setConflict(null);
                }}
              >
                إلغاء الحفظ
              </button>
            </div>
          </section>
        )}
      </section>
      <section
        className={styles.panel}
        aria-label="المحاولات السحابية"
        aria-busy={listLoading}
      >
        <h2>محاولاتي المحفوظة</h2>
        {cloudError && (
          <p role="alert">
            تعذر تحميل سجل الحساب. بيانات الجهاز باقية؛ استخدم إعادة تحميل
            الحساب والمحاولات للمحاولة مجددًا.
          </p>
        )}
        <div className={styles.filters}>
          <label>
            بحث في المحاولات{" "}
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="المهمة أو معرّف المحاولة"
            />
          </label>
          <label>
            حالة المحاولة{" "}
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
            >
              <option value="all">جميع الحالات</option>
              <option value="complete">مكتملة</option>
              <option value="in-progress">قيد الإنجاز</option>
            </select>
          </label>
          <label>
            الترتيب{" "}
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">الأحدث أولًا</option>
              <option value="oldest">الأقدم أولًا</option>
            </select>
          </label>
        </div>
        {listLoading && <p>جارٍ تحميل سجل الحساب…</p>}
        {!listLoading && items.length > 0 && !visibleItems.length && (
          <p role="status">لا محاولات تطابق البحث والفلترة.</p>
        )}
        <p className={styles.note}>
          مؤشر نشاط في الصفحة:{" "}
          {items.filter((i) => i.state === "complete").length} محاولات مكتملة من{" "}
          {items.length} معروضة. لا درجة كفاءة أو ترتيب مهني.
        </p>
        {!items.length && (
          <p>
            لا توجد محاولات محفوظة معروضة. ابدأ من{" "}
            <Link className="text-link" href="/tracks">
              المسارات
            </Link>{" "}
            أو اختر نقل محاولة من هذا الجهاز.
          </p>
        )}
        <div className={styles.cards}>
          {visibleItems.map((item) => (
            <article key={item.id}>
              <h3>{adapters[item.kind].title}</h3>
              <p>
                {item.state === "complete" ? "مكتملة" : "قيد التنفيذ"} · الإصدار
                السحابي {item.revision}
              </p>
              <p>
                <time dateTime={item.updatedAt}>
                  {new Date(item.updatedAt).toLocaleString("ar-SA")}
                </time>
              </p>
              <div className={styles.actions}>
                <button
                  className="button"
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void action(async () => {
                      const data = (await api("attempts/" + item.id)) as {
                        record: CloudRecord;
                      };
                      setOpened(recordSchema.parse(data.record));
                      setConfirmRestore(false);
                    })
                  }
                >
                  فتح المحاولة والتقرير: {adapters[item.kind].title}
                </button>
                <button
                  className="button"
                  type="button"
                  disabled={busy}
                  onClick={() => setDeleting(item)}
                >
                  حذف المحاولة: {adapters[item.kind].title}
                </button>
              </div>
            </article>
          ))}
        </div>
        {cursor && (
          <button
            className="button"
            type="button"
            disabled={busy}
            onClick={() => void action(() => refresh(true))}
          >
            عرض محاولات أقدم
          </button>
        )}
      </section>
      {deleting && (
        <section className={styles.panel} aria-label="تأكيد حذف المحاولة">
          <h2>حذف المحاولة السحابية وتقريرها؟</h2>
          <p>
            {adapters[deleting.kind].title}. الحذف نهائي من الحساب ولا يحذف
            بيانات الجهاز.
          </p>
          <div className={styles.actions}>
            <button
              type="button"
              className="button"
              disabled={busy}
              onClick={() => setDeleting(null)}
            >
              إلغاء الحذف
            </button>
            <button
              className="button"
              type="button"
              disabled={busy}
              onClick={() =>
                void action(async () => {
                  await api("attempts/" + deleting.id, {
                    method: "DELETE",
                    body: JSON.stringify({ revision: deleting.revision }),
                  });
                  if (opened?.id === deleting.id) setOpened(null);
                  setDeleting(null);
                  await refresh();
                  setMessage(
                    "حُذفت النسخة السحابية وتقريرها. النسخة المحلية باقية.",
                  );
                })
              }
            >
              تأكيد الحذف النهائي
            </button>
          </div>
        </section>
      )}
      {opened && (
        <section
          id="opened-attempt"
          className={styles.panel}
          aria-label="المحاولة المفتوحة"
        >
          <h2>{adapters[opened.kind].title} · النسخة المحفوظة</h2>
          <p>
            للاستكمال، تُنقل النسخة إلى مفتاح المهمة المحلي بعد تأكيدك. تُحفظ نسخة
            احتياطية من المحتوى السابق قبل الاستبدال. لا تحدث مزامنة تلقائية.
          </p>
          {confirmRestore ? (
            <div>
              <p>
                هل توافق على استعادة هذه النسخة على الجهاز؟ أي بيانات محلية
                سابقة ستُنسخ احتياطيًا أولًا.
              </p>
              <div className={styles.actions}>
                <button
                  className="button primary"
                  type="button"
                  onClick={() =>
                    void action(async () => {
                      restoreLocal(opened.kind, JSON.parse(opened.payloadJson));
                      location.assign(adapters[opened.kind].route);
                    })
                  }
                >
                  تأكيد الاستعادة وفتح المهمة
                </button>
                <button
                  className="button"
                  type="button"
                  onClick={() => setConfirmRestore(false)}
                >
                  إلغاء الاستعادة
                </button>
              </div>
            </div>
          ) : (
            <button
              className="button primary"
              type="button"
              onClick={() => setConfirmRestore(true)}
            >
              استكمال المحاولة على هذا الجهاز
            </button>
          )}
          <SavedReport record={opened} />
        </section>
      )}
      {message && (
        <p role="status" className={styles.success}>
          {message}
        </p>
      )}
      {failure && (
        <p role="alert" className={styles.error}>
          {failure}
        </p>
      )}
    </>
  );
}
