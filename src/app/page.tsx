import Link from "next/link";
import {
  ArrowLeft,
  FileCheck2,
  Play,
  CheckCircle2,
  GitCompareArrows,
  CircleAlert,
} from "lucide-react";
import { TrackCatalog } from "@/components/track-catalog";
import styles from "./home.module.css";
const steps = [
  ["اختر المسار", "اقرأ الدور والبيانات ومتطلبات المهمة."],
  ["أنجز النسخة الأولى", "نفّذ العمل وسجّل تبرير قراراتك."],
  ["تعامل مع المستجد", "راجع القيد المتغيّر وعدّل مخرجاتك."],
  ["راجع الأدلة", "قارن النسختين والفحوص وحدود التقييم."],
];
const preview = [
  { icon: FileCheck2, title: "النسخة الأولى", detail: "المخرج وتبرير القرار" },
  { icon: CircleAlert, title: "المستجد", detail: "قيد يتغيّر ومعلومة جديدة" },
  {
    icon: GitCompareArrows,
    title: "النسخة المعدّلة",
    detail: "التعديل والفروق عن النسخة الأولى",
  },
  {
    icon: CheckCircle2,
    title: "الأدلة",
    detail: "نتائج الفحوص وما يحتاج إلى مراجعة بشرية",
  },
];
export default function Home() {
  return (
    <main id="main" className={`page-width ${styles.page}`}>
      <section className={styles.hero}>
        <div>
          <h1>
            أثبت مهارتك <span>بعملك</span>
          </h1>
          <p className={styles.description}>
            أنجز مهمة تحاكي العمل، وتعامل مع المستجد، وراجع تقرير أدائك.
          </p>
          <div className={styles.actions}>
            <Link className="button primary large" href="/tracks">
              استكشف المسارات <ArrowLeft size={18} aria-hidden />
            </Link>
            <Link className="button large" href="/review/sample">
              شاهد تقريرًا تجريبيًا
            </Link>
          </div>
          <p className={styles.note}>
            سبعة مسارات متاحة · ابدأ دون حساب · بيانات اصطناعية
          </p>
        </div>
        <aside className={styles.evidence} aria-label="معاينة تقرير الأدلة">
          <div className={styles.previewTitle}>
            <span className="icon-tile">
              <FileCheck2 size={24} aria-hidden />
            </span>
            <div>
              <h2>تقرير الأدلة</h2>
              <p>مثال توضيحي لطريقة توثيق العمل</p>
            </div>
          </div>
          <ol>
            {preview.map(({ icon: Icon, title, detail }) => (
              <li key={title}>
                <Icon size={20} aria-hidden />
                <div>
                  <strong>{title}</strong>
                  <p>{detail}</p>
                </div>
              </li>
            ))}
          </ol>
          <Link href="/review/sample" className="text-link">
            استعرض المثال الكامل <ArrowLeft size={16} aria-hidden />
          </Link>
        </aside>
      </section>
      <section className={styles.section} aria-labelledby="home-tracks-title">
        <div className={styles.sectionHeading}>
          <div>
            <h2 id="home-tracks-title">المسارات المتاحة</h2>
            <p>اختر مجالًا وابدأ بمهمة عملية.</p>
          </div>
          <Link href="/tracks" className="text-link">
            مكتبة المسارات <ArrowLeft size={16} aria-hidden />
          </Link>
        </div>
        <TrackCatalog compact />
      </section>
      <section className={styles.section} aria-labelledby="how-title">
        <h2 id="how-title">كيف يعمل بُرهان؟</h2>
        <ol className={styles.steps}>
          {steps.map(([title, text], i) => (
            <li key={title}>
              <span>{String(i + 1).padStart(2, "0")}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>
      <section className={styles.showcase} aria-labelledby="evidence-title">
        <div>
          <h2 id="evidence-title">العمل، والمستجد، وأثر قرارك.</h2>
          <p>
            تقرير واحد يجمع النسختين والتبريرات والفحوص. اجتياز فحص القواعد
            يختلف عن الحكم على جودة العمل؛ المراجعة المهنية للبشر.
          </p>
          <Link className="button" href="/review/sample">
            شاهد تقريرًا تجريبيًا <FileCheck2 size={18} aria-hidden />
          </Link>
        </div>
        <div className={styles.video}>
          <Play size={32} aria-hidden />
          <h3>شاهد بُرهان أثناء العمل</h3>
          <p>عرض المنصة ومقاطع المحاكاة بالصوت والترجمة العربية.</p>
          <Link className="button primary" href="/demo">
            شاهد فيديو العرض <ArrowLeft size={18} aria-hidden />
          </Link>
        </div>
      </section>
      <div className="trust-strip">
        <FileCheck2 size={22} aria-hidden />
        <p>
          <strong>محاكاة غير مراقبة وتقارير قابلة للمراجعة.</strong> لا تثبت
          الهوية أو النزاهة أو اعتمادًا مهنيًا. الحفظ السحابي اختياري ومشاركة
          البيانات قرارك.
        </p>
        <Link href="/future">
          مستقبل بُرهان <ArrowLeft size={16} aria-hidden />
        </Link>
      </div>
    </main>
  );
}
