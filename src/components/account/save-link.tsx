import Link from "next/link";
import type { AttemptKind } from "@/lib/cloud/codec";
export function AccountSaveLink({ kind }: { kind: AttemptKind }) {
  return (
    <p className="account-save-note">
      <Link className="button" href={"/dashboard?local=" + kind}>
        حفظ المحاولة للحساب أو استعادتها
      </Link>
      <small>
        اختياري؛ النسخة المحلية باقية. لن تُرفع بيانات دون مراجعتك وموافقتك.
      </small>
    </p>
  );
}
