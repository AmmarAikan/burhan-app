import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import "./demo.css";

export const metadata = { title: "فيديو تشغيل بُرهان" };

export default function DemoPage() {
  return (
    <main id="main" className="page-width demo-page">
      <h1>من أول قرار إلى تقرير الأدلة.</h1>
      <p className="muted">
        تسجيل تشغيل فعلي للنسخة العامة، ببيانات رِواق الاصطناعية، يتضمن سؤال
        Gemini حيًا والقرارين ومعاينة مسؤول التوظيف.
      </p>
      <video
        controls
        preload="metadata"
        playsInline
        poster="/burhan-demo-poster.jpg"
        aria-label="فيديو تشغيل محاكاة بُرهان"
        className="demo-video"
      >
        <source src="/burhan-demo.mp4" type="video/mp4" />
        متصفحك لا يدعم الفيديو. <a href="/burhan-demo.mp4">افتح ملف التسجيل</a>.
      </video>
      <p className="footnote">
        التسجيل دون تعليق صوتي. يعرض تجربة غير مراقبة؛ لا يثبت هوية أو كفاءة
        مهنية معتمدة.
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
        <a href="/burhan-demo.mp4" className="button">
          افتح ملف الفيديو
        </a>
      </div>
    </main>
  );
}
