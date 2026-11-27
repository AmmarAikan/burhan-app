import Link from "next/link";
import { ArrowLeft, Check, FileCheck2 } from "lucide-react";
import { CHANNELS, money } from "@/lib/scenario";
export default function Home() {
  return (
    <main id="main" className="landing page-width">
      <section className="hero">
        <div className="hero-copy">
          <h1>
            قراراتك تحكي
            <br />
            <span>ما لا تقوله سيرتك.</span>
          </h1>
          <p className="hero-description">
            خُض مهمة تسويق رقمي، اتخذ قرارك، ثم تعامل مع مستجد حقيقي الملامح. حوّل
            طريقة تفكيرك إلى أدلة يمكن لمسؤول التوظيف مراجعتها.
          </p>
          <Link href="/simulation" className="button primary large">
            ابدأ محاكاة الوظيفة <ArrowLeft size={19} aria-hidden />
          </Link>
          <p className="small muted hero-note">
            بلا تسجيل دخول. شركة وبيانات اصطناعية فقط.
          </p>
        </div>
        <div className="hero-evidence" aria-label="مثال توضيحي لتقرير الأدلة">
          <div className="preview-heading">
            <span className="icon-tile">
              <FileCheck2 size={22} aria-hidden />
            </span>
            <div>
              <strong>من القرار إلى الدليل</strong>
              <p className="small muted">معاينة توضيحية للتقرير</p>
            </div>
            <span className="preview-index">01 / 03</span>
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
      <section className="journey-intro" aria-labelledby="journey-title">
        <div>
          <h2 id="journey-title">
            مهمة واحدة.
            <br />
            فرصة لتُظهر كيف تفكّر.
          </h2>
          <p className="muted">دورك اليوم: أخصائي تسويق رقمي.</p>
        </div>
        <ol className="journey-list">
          <li>
            <span>01</span>
            <div>
              <h3>اقرأ البيانات واتخذ قرارك</h3>
              <p>وزّع 1000 دولار بين ثلاث قنوات، واشرح اختيارك.</p>
            </div>
          </li>
          <li>
            <span>02</span>
            <div>
              <h3>تكيّف مع المستجد</h3>
              <p>ميزانية أقل وقيد جديد. كيف تتغير أولوياتك؟</p>
            </div>
          </li>
          <li>
            <span>03</span>
            <div>
              <h3>اعرض الأدلة وراء القرار</h3>
              <p>سؤال متابعة وتقرير يجمع قراراتك وفحوص القواعد.</p>
            </div>
          </li>
        </ol>
      </section>
      <div className="trust-strip">
        <FileCheck2 size={21} aria-hidden />
        <p>
          <strong>تقرير أداء في محاكاة تجريبية غير مراقبة.</strong> يوضح ما حدث
          داخل التجربة؛ تقييم المنطق المهني يبقى للمراجع البشري.
        </p>
        <Link href="/review/sample">
          استعرض تقريرًا تجريبيًا <ArrowLeft size={16} aria-hidden />
        </Link>
      </div>
    </main>
  );
}
