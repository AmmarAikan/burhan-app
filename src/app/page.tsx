import Link from "next/link";
import { ArrowLeft, Check, FileCheck2 } from "lucide-react";
import { CHANNELS, money } from "@/lib/scenario";
import { TrackCatalog } from "@/components/track-catalog";
import styles from "./home.module.css";
const steps = [
  ["اختر المسار", "ابدأ من مجال مهني يناسب اهتماماتك."],
  ["استلم مهمة عملية", "اقرأ الحالة والبيانات والمتطلبات وحدود التقييم."],
  ["نفّذ العمل", "أنجز المخرجات وسجّل أسباب قراراتك."],
  ["تعامل مع مستجد", "راجع عملك بعد تغير الظروف أو وصول معلومات جديدة."],
  ["راجع تقرير الأدلة", "قارن النسختين وافهم الفحوص وما يحتاج مراجعة بشرية."],
];
export default function Home() {
  return (
    <main id="main" className={"page-width " + styles.page}>
      <section className={styles.hero}>
        <div>
          <p className={styles.eyebrow}>بُرهان · منصة لإثبات المهارات العملية</p>
          <h1>
            مهاراتك تُثبتها أعمالك،
            <br />
            <span>لا كلمات سيرتك الذاتية.</span>
          </h1>
          <p className={styles.description}>
            خُض محاكاة عملية في مجالات مهنية متعددة. أنجز المهمة، تعامل مع
            التغييرات، وراجع الأدلة التي توضح كيف وصلت إلى النتيجة.
          </p>
          <div className={styles.actions}>
            <Link className="button primary large" href="/tracks">
              استكشف المسارات <ArrowLeft size={18} aria-hidden />
            </Link>
            <Link
              className="button large"
              href="/tracks/data/tasks/operations-analysis"
            >
              ابدأ تجربة عملية
            </Link>
            <Link className="text-link" href="/dashboard">
              إنجازاتي ومحاولاتي
            </Link>
          </div>
          <p className={styles.note}>
            سبعة مسارات عملية متاحة · دون تسجيل دخول · بيانات اصطناعية
          </p>
        </div>
        <aside className={styles.evidence} aria-label="من العمل إلى الدليل">
          <span className="icon-tile">
            <FileCheck2 size={24} aria-hidden />
          </span>
          <h2>قصة عملك، موثّقة.</h2>
          <p>التقرير يجمع ما أنجزته وكيف عدّلته، مع نتائج الفحوص وحدودها.</p>
          <ol>
            <li>
              <span>01</span>
              <div>
                <strong>مخرج أول</strong>
                <p>عملك وتبرير قرارك</p>
              </div>
            </li>
            <li>
              <span>02</span>
              <div>
                <strong>مستجد واقعي</strong>
                <p>ظروف تتغير، وقرار يُراجع</p>
              </div>
            </li>
            <li>
              <span>03</span>
              <div>
                <strong>نسخة معدّلة + أدلة</strong>
                <p>فروق واضحة ومراجعة بشرية</p>
              </div>
            </li>
          </ol>
          <Link className="text-link" href="/review/sample">
            استعرض تقرير التسويق التجريبي <ArrowLeft size={16} aria-hidden />
          </Link>
        </aside>
      </section>
      <section className={styles.section} aria-labelledby="home-tracks-title">
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.eyebrow}>مجالات متعددة، طريقة عمل مشتركة</p>
            <h2 id="home-tracks-title">
              اختر المجال الذي تريد أن تُظهر فيه مهارتك
            </h2>
          </div>
          <p>مهام عملية بحدود تقييم واضحة لكل مسار.</p>
        </div>
        <TrackCatalog compact />
      </section>
      <section className={styles.section} aria-labelledby="how-title">
        <div className={styles.sectionHeading}>
          <h2 id="how-title">كيف يعمل بُرهان؟</h2>
          <p>مهمة عملية، ثم فرصة لتوضيح كيف تفكّر وتتكيّف.</p>
        </div>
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
      <section className={styles.section} aria-labelledby="audience-title">
        <h2 id="audience-title">لمن صُمم بُرهان؟</h2>
        <div className={styles.audiences}>
          <article>
            <h3>المتقدمون للوظائف</h3>
            <p>
              اعرض قراراتك وتعديلاتك ومخرجاتك العملية إلى جانب سيرتك الذاتية.
            </p>
          </article>
          <article>
            <h3>الطلاب والمتعلمون</h3>
            <p>
              تعرّف على مواقف العمل ومتطلباته، وراجع نتائج محاولاتك ونقاط
              التحسين.
            </p>
          </article>
          <article>
            <span className={styles.planned}>أدوات الشركات قيد التطوير</span>
            <h3>الشركات ومسؤولو التوظيف</h3>
            <p>
              الرؤية: إعداد تقييمات عملية ومراجعة أدلة يصرح المرشح بمشاركتها.
              لوحة الشركات وحسابات المؤسسات والمشاركة المصرح بها غير متاحة
              حاليًا؛ قرار التوظيف يبقى للبشر.
            </p>
          </article>
        </div>
      </section>
      <section
        className={styles.marketing}
        aria-labelledby="marketing-example-title"
      >
        <div>
          <p className={styles.eyebrow}>مثال من المسارات المتاحة</p>
          <h2 id="marketing-example-title">
            كيف تتخذ قرارًا تسويقيًا حين تتغير الميزانية؟
          </h2>
          <p>
            في مسار التسويق الرقمي توزّع الميزانية، ثم تتعامل مع قيد جديد وتشرح
            تعديلك. محاكاة العمل التكيفية وGemini متاحان ضمن هذا المسار.
          </p>
          <div className={styles.actions}>
            <Link href="/simulation" className="button primary">
              ابدأ محاكاة التسويق الرقمي <ArrowLeft size={17} aria-hidden />
            </Link>
            <Link href="/demo" className="button">
              شاهد الفيديو بالصوت والترجمة
            </Link>
          </div>
        </div>
        <div className="hero-evidence" aria-label="مثال توضيحي لتقرير التسويق">
          <div className="preview-heading">
            <FileCheck2 size={22} aria-hidden />
            <div>
              <strong>من القرار إلى الدليل</strong>
              <p className="small muted">مثال توضيحي من التسويق الرقمي</p>
            </div>
          </div>
          <div className="preview-budget">
            <div>
              <span className="small muted">الميزانية الأولى</span>
              <strong dir="ltr">
                1,000 <small>$</small>
              </strong>
            </div>
            <ArrowLeft size={24} aria-hidden />
            <div>
              <span className="small muted">بعد المستجد</span>
              <strong dir="ltr">
                700 <small>$</small>
              </strong>
            </div>
          </div>
          <div className="preview-bars">
            {CHANNELS.map((channel, i) => (
              <div key={channel.id} className="preview-bar-row">
                <span>{channel.shortName}</span>
                <div className="bar-track">
                  <div
                    style={{
                      width: `${[80, 40, 20][i]}%`,
                      background: channel.color,
                    }}
                  />
                </div>
                <span dir="ltr">{money([400, 200, 100][i])}</span>
              </div>
            ))}
          </div>
          <div className="preview-bottom">
            <Check size={17} aria-hidden />
            <span>قرار واضح. تبرير محفوظ. دليل قابل للمراجعة.</span>
          </div>
        </div>
      </section>
      <div className="trust-strip">
        <FileCheck2 size={21} aria-hidden />
        <p>
          <strong>أدلة من محاكاة تجريبية غير مراقبة.</strong> الفحوص الموضوعية
          لا تثبت الهوية أو الكفاءة المهنية النهائية. الحفظ محلي أو سحابي
          اختياري للحساب؛ جودة الاستنتاج وقرار التوظيف للمراجعة البشرية.
        </p>
        <Link href="/tracks">
          استكشف المسارات <ArrowLeft size={16} aria-hidden />
        </Link>
      </div>
    </main>
  );
}
