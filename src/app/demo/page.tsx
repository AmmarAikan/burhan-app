import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import "./demo.css";

export const metadata = {
  title: "فيديو بُرهان 2.0 — منصة متعددة المسارات",
  description:
    "جولة مصورة في التسويق الرقمي وتطوير الويب والإنجليزية المهنية وتحليل البيانات، من المهمة العملية إلى تقرير الأدلة.",
};

export default function DemoPage() {
  return (
    <main id="main" className="page-width demo-page">
      <h1>بُرهان 2.0 — من المهارة إلى دليل.</h1>
      <p className="muted">
        جولة بصوت بشري عبر أربعة مسارات عملية: التسويق الرقمي، وتطوير الويب،
        والإنجليزية المهنية، وتحليل البيانات. تسجيل حقيقي للواجهات الحالية
        ببيانات اصطناعية، من القرار الأول إلى المستجد وتقرير الأدلة.
      </p>
      <video
        controls
        preload="metadata"
        playsInline
        poster="/burhan-overview-poster.jpg"
        aria-label="فيديو بُرهان 2.0 بصوت بشري"
        className="demo-video overview-video"
      >
        <source src="/burhan-overview-narrated.mp4" type="video/mp4" />
        <track kind="captions" src="/burhan-overview-ar.vtt" srcLang="ar" label="العربية" default />
        <a href="/burhan-overview-narrated.mp4">افتح فيديو بُرهان 2.0</a>.
      </video>
      <p className="footnote">
        تعليق صوتي بشري وترجمة عربية متزامنة، دون موسيقى. مشهد
        الحساب يستخدم Firebase Emulator محليًا؛ لا يثبت تسجيل Google الحي.
        الفحوص حسابية وبنيوية، وجودة القرارات للمراجعة البشرية. أدوات الشركات
        ما زالت قيد التطوير.
      </p>
      <div className="empty-actions">
        <Link href="/tracks" className="button primary">
          استعرض المسارات
          <ArrowLeft size={18} aria-hidden />
        </Link>
        <a href="/burhan-overview-narrated.mp4" className="button">
          افتح فيديو بُرهان 2.0
        </a>
      </div>
      <details className="demo-description">
        <summary>وصف نصي لجولة بُرهان 2.0</summary>
        <p>
          تبدأ الجولة بفكرة إثبات المهارة عبر العمل، ثم تعرض المسارات المتاحة
          والمجالات قيد التطوير. يتغير توزيع ميزانية التسويق بعد مستجد، ويتطور
          نموذج التسجيل في محرر HTML وCSS لتلبية متطلبات الهاتف. يعيد المستخدم
          صياغة بريد مهني بعد تغير المعلومات، ثم يصحح تحليل الطلبات والمرتجعات
          ويقارن الأولويات. وتختتم الجولة بحساب اختبار محلي، وحفظ المحاولات بعد
          الموافقة، وتقرير قابل لتنزيله بصيغة JSON وحدود التقييم.
        </p>
      </details>
      <h2>العرض السابق — محاكاة التسويق الرقمي</h2>
      <p className="muted">
        تسجيل النسخة السابقة ببيانات رِواق الاصطناعية، مع سؤال Gemini حي
        موثق وتعليق صوتي وترجمة عربية. محفوظ هنا دون تغيير.
      </p>
      <video
        controls
        preload="metadata"
        playsInline
        poster="/burhan-demo-narrated-poster.jpg"
        aria-label="العرض السابق لمحاكاة التسويق الرقمي"
        className="demo-video"
      >
        <source src="/burhan-demo-narrated.mp4" type="video/mp4" />
        <track
          kind="captions"
          src="/burhan-demo-ar.vtt"
          srcLang="ar"
          label="العربية"
          default
        />
        <a href="/burhan-demo-narrated.mp4">افتح ملف التسجيل</a>.
      </video>
      <p className="footnote">
        بتعليق صوتي وترجمة نصية عربية. يعرض الفيديو محاكاة غير مراقبة، وهوية
        المرشح واستخدام أدوات الذكاء الاصطناعي الخارجية خارج نطاق التحقق.
      </p>
      <details className="demo-description">
        <summary>وصف نصي لمحتوى الفيديو</summary>
        <p>
          يبدأ التسجيل بالصفحة الرئيسية ثم بيانات رِواق الافتراضية. يوزع المرشح
          1000 دولار: 450 للبحث و350 للتواصل و200 للبريد، ويبرر اختياره. يظهر
          تخفيض الميزانية وسقف البريد؛ يعدّل إلى 400 و200 و100. يظهر سؤال Gemini
          حي مرتبط بالتغيير ويجيب المرشح. يعرض التقرير الفروق والتبريرات وعشرة
          فحوص قواعد، ثم منظور المراجع وحدود الثقة.
        </p>
      </details>
      <div className="empty-actions">
        <Link href="/simulation" className="button primary">
          جرّب المحاكاة بنفسك
          <ArrowLeft size={18} aria-hidden />
        </Link>
        <a href="/burhan-demo-narrated.mp4" className="button">
          افتح ملف الفيديو
        </a>
        <a href="/burhan-demo.mp4" className="button">
          النسخة الأصلية الصامتة
        </a>
      </div>
    </main>
  );
}
