import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { tracks } from "@/lib/tracks";
import styles from "./tracks.module.css";

export const metadata = {
  title: "مسارات المحاكاة",
  description:
    "استعرض مسارات بُرهان السبعة ومهام التسويق الرقمي وتطوير الويب والإنجليزية المهنية المتاحة.",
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
          والإنجليزية المهنية متاحة الآن؛ تعرّف على خطط المسارات الأخرى
          ومتطلباتها قبل إتاحتها.
        </p>
      </header>
      <section className={styles.catalog} aria-label="مسارات بُرهان">
        {tracks.map((track, index) => (
          <article
            key={track.id}
            className={`${styles.trackCard} ${track.ready ? styles.availableCard : ""}`}
            aria-labelledby={`track-${track.id}`}
          >
            <div className={styles.cardTop}>
              <span className={styles.trackNumber}>
                {String(index + 1).padStart(2, "0")}
              </span>
              <span
                className={`${styles.badge} ${track.ready ? styles.good : styles.neutral}`}
              >
                {track.ready ? "متاح" : "قيد التطوير"}
              </span>
            </div>
            <h2 id={`track-${track.id}`}>{track.name}</h2>
            <p>{track.brief}</p>
            <Link
              className={`button ${track.ready ? "primary" : ""} ${styles.cardAction}`}
              href={track.href}
              aria-label={
                track.ready
                  ? `${track.id !== "marketing" ? "استعرض المهمة" : "ابدأ المحاكاة"}: ${track.name}`
                  : `استعرض خطة المسار: ${track.name}`
              }
            >
              {track.ready
                ? track.id !== "marketing"
                  ? "استعرض المهمة"
                  : "ابدأ المحاكاة"
                : "استعرض خطة المسار"}{" "}
              <ArrowLeft size={17} aria-hidden />
            </Link>
          </article>
        ))}
      </section>
    </main>
  );
}
