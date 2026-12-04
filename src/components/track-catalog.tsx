import {
  TrackProgress,
  ContinueTrack,
} from "@/components/assessment/local-activity";
import Link from "next/link";
import {
  ArrowLeft,
  Megaphone,
  Code2,
  ChartNoAxesCombined,
  Languages,
  ShieldCheck,
  PenTool,
  ListTodo,
} from "lucide-react";
import { tracks } from "@/lib/tracks";
import styles from "@/app/tracks/tracks.module.css";
const icons = {
  marketing: Megaphone,
  web: Code2,
  data: ChartNoAxesCombined,
  english: Languages,
  cyber: ShieldCheck,
  design: PenTool,
  projects: ListTodo,
};
export function TrackCatalog({
  future = false,
  compact = false,
}: {
  future?: boolean;
  compact?: boolean;
}) {
  return (
    <section
      className={`${styles.catalog} ${compact ? styles.compact : ""}`}
      aria-label="مسارات بُرهان"
    >
      {tracks.map((track, index) => {
        const Icon = icons[track.id];
        return (
          <article
            key={track.id}
            className={`${styles.trackCard} ${track.ready ? styles.availableCard : ""}`}
            aria-labelledby={`track-${track.id}`}
          >
            <div className={styles.cardTop}>
              <span className={styles.trackNumber}>
                <Icon size={22} aria-hidden />{" "}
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
            <TrackProgress id={track.id} showEmpty={!compact} />
            <ContinueTrack id={track.id} />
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
        );
      })}
      {future && (
        <article className={`${styles.trackCard} ${styles.futureCard}`}>
          <span className={styles.badge}>رؤية مستقبلية · ليست اختبارًا</span>
          <h2>مستقبل بُرهان — Future of BURHAN</h2>
          <p>
            كيف تتطور المسارات، وما رؤية بُرهان للشركات؟ تعرّف على المخطط له وحدود
            ما هو متاح الآن.
          </p>
          <Link href="/future" className="button">
            استكشف مستقبل بُرهان <ArrowLeft size={17} aria-hidden />
          </Link>
        </article>
      )}
    </section>
  );
}
