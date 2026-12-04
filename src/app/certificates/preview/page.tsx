import Link from "next/link";
import { CertificatePreview } from "@/components/certificates/preview";
export const metadata = { title: "نموذج شهادة الإتمام" };
export default function Page() {
  return (
    <main id="main" className="page-width support-page">
      <Link href="/dashboard" className="text-link">
        العودة إلى إنجازاتي
      </Link>
      <h1>نموذج شهادة الإتمام</h1>
      <p>
        هذه معاينة توضيحية غير صادرة. لإصدار شهادتك، افتح «شهاداتي» في حسابك بعد
        إتمام مهمة المسار وحفظها واجتياز متطلبات الإتمام.
      </p>
      <CertificatePreview />
    </main>
  );
}
