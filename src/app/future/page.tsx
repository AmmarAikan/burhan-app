import Link from "next/link";
import { ArrowLeft, Building2, Route, Layers3 } from "lucide-react";
export const metadata = {
  title: "مستقبل بُرهان",
  description:
    "رؤية تطور بُرهان والمسارات وأدوات الشركات المستقبلية؛ ليست مسار اختبار.",
};
export default function FuturePage() {
  return (
    <main id="main" className="page-width future-page">
      <Link className="text-link" href="/tracks">
        العودة إلى المسارات
      </Link>
      <header>
        <h1>مستقبل بُرهان</h1>
        <p>من مهمة عملية إلى أدلة أوضح، وتجربة تقييم تنمو مع احتياجات العمل.</p>
        <p className="muted">
          هذه صفحة رؤية وخارطة تطور، وليست مسار اختبار أو وعدًا بموعد إطلاق.
        </p>
      </header>
      <section className="future-now">
        <h2>متاح الآن</h2>
        <p>
          سبعة مسارات بمحاكاة عملية، وحفظ محلي، وحفظ اختياري للحساب، وتقارير
          أدلة. كل مهمة تبيّن نطاق فحوصها وحدود المراجعة البشرية.
        </p>
        <Link href="/tracks" className="button primary">
          استكشف المهام المتاحة <ArrowLeft size={17} aria-hidden />
        </Link>
      </section>
      <div className="future-grid">
        <section>
          <Route size={26} aria-hidden />
          <p className="future-status">مخطط له مستقبلًا</p>
          <h2>مهام أعمق في المسارات الحالية</h2>
          <ul>
            <li>توسيع بنك الأسئلة والمهام العملية.</li>
            <li>تنويع سيناريوهات المحاكاة ومستويات الصعوبة.</li>
            <li>تحسين تقييم المخرجات بما يلائم حدود كل مهارة.</li>
            <li>حالات أقرب لتحديات سوق العمل.</li>
          </ul>
        </section>
        <section>
          <Layers3 size={26} aria-hidden />
          <p className="future-status">مخطط له مستقبلًا</p>
          <h2>مجالات تتطور وفق الحاجة</h2>
          <p>
            استكمال أي مكونات غير مكتملة في المسارات الحالية، وإضافة تخصصات
            ومهام مستقبلية بحسب الحاجة والأدلة. لا توجد أسماء أو مواعيد إطلاق
            معتمدة للإعلان عنها الآن.
          </p>
        </section>
      </div>
      <section className="future-employers">
        <div>
          <Building2 size={30} aria-hidden />
          <p className="future-status">رؤية مستقبلية · غير متاح حاليًا</p>
          <h2>
            بُرهان للشركات <span lang="en">BURHAN for Employers</span>
          </h2>
          <p>
            مساعدة مسؤولي التوظيف على مراجعة أدلة عملية يختار أصحابها مشاركتها،
            مع بقاء قرار التوظيف النهائي للبشر.
          </p>
        </div>
        <ul>
          <li>إنشاء اختبارات مخصصة للمتقدمين للوظائف.</li>
          <li>اختيار أسئلة ومهام من بنك بُرهان، وإعداد أسئلة خاصة بالشركة.</li>
          <li>تحديد المهارات المطلوبة ومحتوى الاختبار ومستوى الصعوبة.</li>
          <li>
            إرسال الاختبارات للمتقدمين ومراجعة النتائج والتقارير المصرح
            بمشاركتها.
          </li>
        </ul>
        <p className="future-boundary">
          حسابات الشركات وصلاحيات المؤسسات وإرسال الاختبارات ومشاركة تقارير
          المستخدمين غير متاحة الآن. لا تمنح هذه الصفحة أو تفضيلات الحساب أي
          وصول لبيانات الآخرين.
        </p>
      </section>
      <Link href="/dashboard" className="text-link">
        تابع رحلتك الحالية في إنجازاتي <ArrowLeft size={17} aria-hidden />
      </Link>
    </main>
  );
}
