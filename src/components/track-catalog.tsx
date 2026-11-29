import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { tracks } from "@/lib/tracks";
import styles from "@/app/tracks/tracks.module.css";
export function TrackCatalog() {
  return (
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
  );
}
