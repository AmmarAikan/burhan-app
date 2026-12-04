"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  GoogleAuthProvider,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  reauthenticateWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from "firebase/auth";
import {
  clientAuth,
  publicConfig,
  redirectAvailable,
} from "@/lib/firebase/client";
import { profileSchema, type Profile } from "@/lib/cloud/profile";
type AuthState = {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  busy: boolean;
  error: string;
  notice: string;
  deletionPending: boolean;
  configured: boolean;
  api: (
    path: string,
    init?: RequestInit,
    expectedOwner?: string,
  ) => Promise<unknown>;
  login: (redirect?: boolean) => Promise<void>;
  logout: () => Promise<void>;
  reloadProfile: () => Promise<void>;
  reauthenticate: () => Promise<void>;
  finishDeletion: () => Promise<void>;
  beginDeletion: () => void;
};
export class CloudError extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(code);
  }
}
const Context = createContext<AuthState | null>(null);
export function useAccount() {
  const value = useContext(Context);
  if (!value) throw new Error("Account context missing");
  return value;
}
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null),
    [profile, setProfile] = useState<Profile | null>(null),
    [loading, setLoading] = useState(() => !!publicConfig()),
    [busy, setBusy] = useState(false),
    [deletionPending, setDeletionPending] = useState(false),
    [notice, setNotice] = useState(""),
    [error, setError] = useState("");
  const current = useRef<User | null>(null),
    controller = useRef<AbortController | null>(null);
  async function api(path: string, init?: RequestInit, expectedOwner?: string) {
    const owner = current.current;
    if (!owner) throw new CloudError(401, "unauthenticated");
    if (expectedOwner && owner.uid !== expectedOwner)
      throw new CloudError(401, "session-changed");
    const token = await owner.getIdToken();
    if (current.current?.uid !== owner.uid)
      throw new CloudError(401, "session-changed");
    const response = await fetch("/api/account/" + path, {
      ...init,
      headers: {
        "Content-Type":
          new Headers(init?.headers).get("Content-Type") ?? "application/json",
        Authorization: "Bearer " + token,
      },
      cache: "no-store",
      signal: controller.current?.signal,
    });
    const body = await response.json();
    if (current.current?.uid !== owner.uid)
      throw new CloudError(401, "session-changed");
    if (!response.ok) {
      if (body.error === "account-deleting") setDeletionPending(true);
      throw new CloudError(response.status, body.error ?? "unavailable");
    }
    return body;
  }
  async function reloadProfile() {
    const owner = current.current;
    if (!owner) return;
    try {
      const p = profileSchema.parse(await api("profile"));
      if (current.current?.uid === owner.uid) {
        setProfile(p);
        setError("");
      }
    } catch (error) {
      if (error instanceof CloudError && error.code === "account-deleting") {
        if (current.current?.uid === owner.uid) setDeletionPending(true);
        return;
      }
      if (current.current?.uid === owner.uid)
        setError(
          "تعذر فتح ملف الحساب. تحقق من إعداد الخادم وقواعد Firebase؛ الحفظ المحلي يعمل.",
        );
    }
  }
  useEffect(() => {
    let unsubscribe: (() => void) | undefined,
      active = true;
    if (!publicConfig()) return;
    void clientAuth()
      .then((auth) => {
        if (!active || !auth) return;
        unsubscribe = onAuthStateChanged(
          auth,
          (next) => {
            controller.current?.abort();
            controller.current = new AbortController();
            current.current = next;
            setUser(next);
            setProfile(null);
            setDeletionPending(false);
            setError("");
            setLoading(false);
            if (next) void reloadProfile();
          },
          () => {
            if (active) {
              setLoading(false);
              setError("تعذر استعادة جلسة الحساب. يمكنك المتابعة كزائر.");
            }
          },
        );
        void getRedirectResult(auth).catch(() => {
          if (active)
            setError(
              "تعذر إكمال تسجيل الدخول بالتحويل. أعد المحاولة أو استخدم النافذة المنبثقة.",
            );
        });
      })
      .catch(() => {
        if (active) {
          setLoading(false);
          setError("إعداد الحساب غير متاح. وضع الزائر يعمل.");
        }
      });
    return () => {
      active = false;
      unsubscribe?.();
      controller.current?.abort();
      current.current = null;
    };
    // Auth subscription owns the session; API always reads the current user ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  async function login(redirect = false) {
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const auth = await clientAuth();
      if (!auth) throw new Error();
      if (redirect) {
        if (!redirectAvailable()) throw new Error();
        await signInWithRedirect(auth, new GoogleAuthProvider());
      } else await signInWithPopup(auth, new GoogleAuthProvider());
    } catch {
      setError(
        "لم يكتمل تسجيل الدخول. اسمح بالنافذة المنبثقة وأعد المحاولة؛ التحويل يحتاج نطاق مصادقة مطابقًا للموقع ومهيأً وفق Firebase.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    setBusy(true);
    try {
      const auth = await clientAuth();
      if (auth) await signOut(auth);
    } catch {
      setError("تعذر تسجيل الخروج. أعد المحاولة.");
    } finally {
      setBusy(false);
    }
  }
  async function reauthenticate() {
    const owner = current.current;
    if (!owner) throw new CloudError(401, "unauthenticated");
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({
      prompt: "select_account",
      login_hint: owner.email ?? "",
    });
    await reauthenticateWithPopup(owner, provider);
    if (current.current?.uid !== owner.uid)
      throw new CloudError(401, "session-changed");
    await owner.getIdToken(true);
  }
  async function finishDeletion() {
    current.current = null;
    controller.current?.abort();
    setUser(null);
    setProfile(null);
    setDeletionPending(false);
    setNotice(
      "حُذف الحساب ومحاولاته السحابية نهائيًا. محاولات هذا الجهاز باقية.",
    );
    const auth = await clientAuth();
    if (auth) await signOut(auth);
  }
  return (
    <Context.Provider
      value={{
        user,
        profile,
        loading,
        busy,
        error,
        notice,
        deletionPending,
        configured: !!publicConfig(),
        api,
        login,
        logout,
        reloadProfile,
        reauthenticate,
        finishDeletion,
        beginDeletion: () => setDeletionPending(true),
      }}
    >
      {children}
    </Context.Provider>
  );
}
