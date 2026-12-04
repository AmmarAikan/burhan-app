"use client";
import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LocalCandidate } from "@/lib/cloud/local";
import type { CloudSummary } from "@/lib/cloud/codec";
import { useAccount } from "../account/auth-provider";
import { journeyProgress, kindTrack } from "@/lib/assessment/progress";
type Activity = {
  candidates: LocalCandidate[];
  loading: boolean;
  invalid: string[];
  readError: boolean;
  cloud: CloudSummary[];
  cursor: string | null;
  cloudLoading: boolean;
  cloudError: boolean;
  refreshCloud: (more?: boolean) => Promise<void>;
};
const Context = createContext<Activity>({
  candidates: [],
  loading: true,
  invalid: [],
  readError: false,
  cloud: [],
  cursor: null,
  cloudLoading: false,
  cloudError: false,
  refreshCloud: async () => {},
});
export function LocalActivityProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { user, profile, api, deletionPending } = useAccount();
  const uid = user?.uid;
  const profileReady = !!profile;
  const [cloudState, setCloudState] = useState<{
    uid: string | undefined;
    items: CloudSummary[];
    cursor: string | null;
    loading: boolean;
    error: boolean;
  }>({ uid: undefined, items: [], cursor: null, loading: false, error: false });
  async function refreshCloud(more = false) {
    if (!uid || !profile || deletionPending) return;
    setCloudState((s) => ({
      ...s,
      uid,
      loading: true,
      error: false,
      items: s.uid === uid ? s.items : [],
      cursor: s.uid === uid ? s.cursor : null,
    }));
    try {
      const cursor = more && cloudState.uid === uid ? cloudState.cursor : null;
      const data = (await api(
        "attempts" + (cursor ? "?cursor=" + encodeURIComponent(cursor) : ""),
      )) as { items: CloudSummary[]; cursor: string | null };
      setCloudState((s) => ({
        uid,
        items:
          more && s.uid === uid
            ? [
                ...s.items,
                ...data.items.filter(
                  (i) => !s.items.some((p) => p.id === i.id),
                ),
              ]
            : data.items,
        cursor: data.cursor,
        loading: false,
        error: false,
      }));
    } catch {
      setCloudState((s) =>
        s.uid === uid ? { ...s, loading: false, error: true } : s,
      );
    }
  }
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void refreshCloud();
    });
    // One read per authenticated owner/profile readiness, shared across routes.
    // api verifies the owner again after awaiting and rejects switched sessions.
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, profileReady, deletionPending]);
  const [state, setState] = useState<
    Pick<Activity, "candidates" | "loading" | "invalid" | "readError">
  >({
    candidates: [],
    loading: true,
    invalid: [],
    readError: false,
  });
  useEffect(() => {
    let active = true;
    const load = () => {
      try {
        const hasAttempt = Object.keys(localStorage).some((key) =>
          /^burhan:(assessment:|adaptive:attempt:v1$|simulation:v1$)/.test(key),
        );
        if (!hasAttempt) {
          setState({
            candidates: [],
            loading: false,
            invalid: [],
            readError: false,
          });
          return;
        }
      } catch {
        /* The original scanner handles blocked or unavailable storage. */
      }
      void import("@/lib/cloud/local")
        .then((m) => m.scanLocal())
        .then((data) => {
          if (active) setState({ ...data, loading: false, readError: false });
        })
        .catch(() => {
          if (active)
            setState({
              candidates: [],
              invalid: [],
              loading: false,
              readError: true,
            });
        });
    };
    queueMicrotask(() => {
      if (active) load();
    });
    window.addEventListener("storage", load);
    window.addEventListener("pageshow", load);
    return () => {
      active = false;
      window.removeEventListener("storage", load);
      window.removeEventListener("pageshow", load);
    };
  }, [pathname]);
  const owned = !!uid && cloudState.uid === uid && !deletionPending;
  return (
    <Context.Provider
      value={{
        ...state,
        cloud: owned ? cloudState.items : [],
        cursor: owned ? cloudState.cursor : null,
        cloudLoading: owned ? cloudState.loading : !!uid,
        cloudError: owned && cloudState.error,
        refreshCloud,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export const useLocalActivity = () => useContext(Context);
export function TrackProgress({
  id,
  showEmpty = true,
}: {
  id: string;
  showEmpty?: boolean;
}) {
  const { candidates, loading, cloud, cloudLoading, cloudError, readError } =
    useLocalActivity();
  const attempts = candidates.filter((c) => kindTrack[c.kind] === id);
  if (readError)
    return (
      <small className="track-progress">
        تعذر قراءة تقدم الجهاز؛ أعد تحميل الصفحة.
      </small>
    );
  if (loading || cloudLoading)
    return <small className="track-progress">جارٍ قراءة تقدم الجهاز…</small>;
  const saved = cloud.filter(
    (c) =>
      kindTrack[c.kind] === id &&
      !candidates.some((l) => l.id === c.id && l.kind === c.kind),
  );
  if (!attempts.length && !saved.length)
    return showEmpty ? (
      <small className="track-progress">لم تبدأ مهمة على هذا الجهاز</small>
    ) : null;
  // Default/legacy English tasks are separate required tasks. Marketing variants
  // represent alternative simulations, not extra mandatory tasks.
  const total = id === "english" ? 2 : 1;
  const values = [
    ...attempts.map((c) => ({
      kind: c.kind,
      percent: journeyProgress(c.kind, c.payload).percent,
    })),
    ...saved.map((c) => ({
      kind: c.kind,
      percent: c.progress?.percent ?? (c.state === "complete" ? 100 : 0),
    })),
  ];
  const fraction =
    id === "english"
      ? ["english", "english-four-skills"].reduce(
          (sum, k) =>
            sum +
            Math.max(
              0,
              ...values.filter((v) => v.kind === k).map((v) => v.percent),
            ),
          0,
        ) /
        total /
        100
      : Math.max(0, ...values.map((v) => v.percent)) / 100;
  const percent = Math.floor(fraction * 100);
  return (
    <div className="track-progress">
      <span>
        تقدم المهام في النسخ المتاحة · {percent}%{" "}
        {cloudError ? "· تعذر تحديث الحساب" : ""}
      </span>
      <progress value={percent} max={100} aria-label="تقدم مهام المسار" />
    </div>
  );
}

export function ContinueTrack({ id }: { id: string }) {
  const { candidates } = useLocalActivity();
  const draft = candidates.find(
    (c) =>
      kindTrack[c.kind] === id && !journeyProgress(c.kind, c.payload).complete,
  );
  return draft?.route ? (
    <Link className="track-continue" href={draft.route}>
      متابعة العمل المحفوظ على الجهاز
    </Link>
  ) : null;
}
