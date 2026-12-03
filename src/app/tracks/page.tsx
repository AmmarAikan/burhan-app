import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { TrackCatalog } from "@/components/track-catalog";
import styles from "./tracks.module.css";

export const metadata = {
  title: "مسارات المحاكاة",
  description:
    "استعرض مسارات بُرهان السبعة ومهام التسويق الرقمي وتطوير الويب والإنجليزية المهنية وتحليل البيانات المتاحة.",
};

export default function TracksPage() {
  return (
    <main id="main" dir="rtl" className={`page-width ${styles.page}`}>
      <Link href="/" className={styles.back}>
        <ArrowRight size={17} aria-hidden /> الصفحة الرئيسية
      </Link>
      <header className={styles.hero}>
        <h1>اختر مسار المحاكاة</h1>
        <p>
          سبعة مسارات عملية، ومتطلبات واضحة لكل مهمة. اختر المجال وراجع حدود
          التقييم، ثم ابدأ أو تابع عملك المحفوظ على الجهاز.
        </p>
      </header>
      <TrackCatalog future />
    </main>
  );
}
