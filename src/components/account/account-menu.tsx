"use client";
import Link from "next/link";
import Image from "next/image";
import { useAccount } from "./auth-provider";
import styles from "./account.module.css";
export function AccountMenu() {
  const { user, loading, busy, logout } = useAccount();
  if (loading) return <span className={styles.menu}>تحميل الحساب…</span>;
  if (!user)
    return (
      <Link href="/dashboard" className={styles.menu}>
        تسجيل الدخول
      </Link>
    );
  const photo =
    user.photoURL?.startsWith("https://") &&
    new URL(user.photoURL).hostname.endsWith(".googleusercontent.com")
      ? user.photoURL
      : null;
  return (
    <div className={styles.menu}>
      <Link href="/dashboard">لوحة التحكم</Link>
      <details>
        <summary>
          {photo && (
            <Image
              src={photo}
              alt=""
              width={28}
              height={28}
              unoptimized
              referrerPolicy="no-referrer"
            />
          )}
          <span>{user.displayName || "الحساب"}</span>
        </summary>
        <div>
          <button
            className="button"
            type="button"
            disabled={busy}
            onClick={() => void logout()}
          >
            تسجيل الخروج
          </button>
        </div>
      </details>
    </div>
  );
}
