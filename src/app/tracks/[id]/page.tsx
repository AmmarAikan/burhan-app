import { TrackProgress } from "@/components/assessment/local-activity";
import { CertificateStatus } from "@/components/certificates/status";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { getTrack, tracks } from "@/lib/tracks";
import styles from "../tracks.module.css";

export function generateStaticParams() {
  return tracks.map((track) => ({
    id: track.id === "web" ? "web-development" : track.id,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const track = getTrack(id);
  if (!track) notFound();
  return { title: track.name, description: track.brief };
}

export default async function TrackPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (id === "web") redirect("/tracks/web-development");
  const track = getTrack(id);
  if (!track) notFound();

  return (
    <main id="main" dir="rtl" className={`page-width ${styles.page}`}>
      <Link href="/tracks" className={styles.back}>
        <ArrowRight size={17} aria-hidden /> جميع المسارات
      </Link>
      <header className={styles.hero}>
        <span
          className={`${styles.badge} ${track.ready ? styles.good : styles.neutral}`}
        >
          {track.ready ? "متاح" : "قيد التطوير"}
        </span>
        <h1>{track.name}</h1>
        <p>{track.brief}</p>
      </header>
      <div className={styles.detailGrid}>
        <section
          className={styles.requirements}
          aria-labelledby="requirements-title"
        >
          <h2 id="requirements-title">
            {track.ready
              ? "متطلبات المهمة المتاحة"
              : "متطلبات المهمة المخطط لها"}
          </h2>
          <ul>
            {track.requirements.map((requirement) => (
              <li key={requirement}>{requirement}</li>
            ))}
          </ul>
          {!track.ready && (
            <p className={styles.planNote}>
              متطلبات أولية قابلة للمراجعة أثناء التطوير.
            </p>
          )}
        </section>
        <aside
          className={styles.availability}
          aria-labelledby="availability-title"
        >
          <h2 id="availability-title">حالة التوفر</h2>
          <TrackProgress id={track.id} />
          <CertificateStatus compact trackId={track.id} />
          <p>
            {track.ready
              ? track.id === "web"
                ? "مهمة نموذج التسجيل متاحة باستخدام HTML/CSS فقط، مع معاينة وفحوص وتقرير أدلة. JavaScript غير مدعوم في هذه الدفعة."
                : track.id === "english"
                  ? "اختبار المهارات الأربع متاح مع تقرير أدلة وتسجيل محلي؛ لا تقييم آلي للنطق. مهمة البريد القديمة متاحة أيضًا."
                  : track.id === "data"
                    ? "مهمة تحليل العمليات متاحة بمرحلتين وفحوص حسابية وتقرير أدلة؛ جودة التوصية والتبرير للمراجعة البشرية."
                    : track.id === "projects"
                      ? "مخطط مشروع تفاعلي بحسابات جدول وميزانية وموارد وسجل مخاطر وخطتين؛ جودة القيادة والتفاوض للمراجعة البشرية."
                      : track.id === "design"
                        ? "محرر تدفق وWireframe منخفض الدقة مع تحليل أدلة ونسختين وتقرير قابل للاستعادة. جودة التصميم والوصول للمراجعة البشرية."
                        : track.id === "cyber"
                          ? "محاكاة SOC L1 متاحة بسجلات اصطناعية وتحقيقين وتقرير أدلة. الفحوص بنيوية؛ جودة التحقيق وملاءمة الاستجابة للمراجعة البشرية."
                          : "محاكاة التسويق الرقمي متاحة للتجربة الآن."
              : "هذا المسار قيد التطوير. المهمة العملية والتقييم غير متاحين حاليًا؛ تعرض هذه الصفحة الخطة الأولية فقط."}
          </p>
          {track.ready ? (
            <Link
              href={
                track.id === "web"
                  ? "/tracks/web-development/tasks/registration"
                  : track.id === "english"
                    ? "/tracks/english/tasks/four-skills"
                    : track.href
              }
              className="button primary"
            >
              {track.id === "web"
                ? "ابدأ مهمة نموذج التسجيل"
                : track.id === "english"
                  ? "ابدأ اختبار المهارات الأربع"
                  : track.id === "data"
                    ? "ابدأ مهمة تحليل العمليات"
                    : track.id === "projects"
                      ? "ابدأ تخطيط المشروع"
                      : track.id === "design"
                        ? "ابدأ مهمة UI/UX"
                        : track.id === "cyber"
                          ? "ابدأ تحقيق SOC"
                          : "ابدأ المحاكاة"}{" "}
              <ArrowLeft size={17} aria-hidden />
            </Link>
          ) : (
            <Link href="/simulation" className="button">
              جرّب محاكاة التسويق الرقمي <ArrowLeft size={17} aria-hidden />
            </Link>
          )}
        </aside>
      </div>
    </main>
  );
}
