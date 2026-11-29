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
          استعرض سبعة مسارات للمهارات العملية. مهام التسويق الرقمي وتطوير الويب
          والإنجليزية المهنية وتحليل البيانات متاحة الآن؛ تعرّف على خطط المسارات
          الأخرى ومتطلباتها قبل إتاحتها.
        </p>
      </header>
      <TrackCatalog />
    </main>
  );
}
