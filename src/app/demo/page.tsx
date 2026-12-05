import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import "./demo.css";

export const metadata = {
  title: "بُرهان | أثبت مهارتك بعملك — العرض الرسمي",
  description:
    "أربع تجارب عملية في التسويق الرقمي وتطوير الويب والأمن السيبراني والإنجليزية المهنية، من المهمة إلى تقرير الأدلة وشهادة الإتمام في سبعة مسارات.",
};

export default function DemoPage() {
  return (
    <main id="main" className="page-width demo-page">
      <p className="demo-kicker">العرض الرسمي الأحدث · فريق سَمْت | SAMT</p>
      <h1>بُرهان | أثبت مهارتك بعملك</h1>
      <p className="muted">
        جولة عملية في منصة بُرهان، نستعرض خلالها أربع تجارب في التسويق الرقمي
        وتطوير الويب والأمن السيبراني واللغة الإنجليزية المهنية، ونوضح رحلة
        المستخدم من تنفيذ المهمة إلى تقرير الأدلة وشهادة الإتمام.
      </p>
      <div className="demo-official-meta" aria-label="معلومات العرض الرسمي">
        <span>دقيقتان و46 ثانية</span>
        <span>سبعة مسارات عملية</span>
        <span>شهادات إتمام في المسارات السبعة وفق المتطلبات</span>
      </div>
      <video
        controls
        preload="none"
        playsInline
        poster="/burhan-official-poster.jpg"
        aria-label="العرض الرسمي لبُرهان — أربع تجارب عملية"
        className="demo-video overview-video"
      >
        <source src="/burhan-official-demo.mp4" type="video/mp4" />
        <a href="/burhan-official-demo.mp4">افتح العرض الرسمي لبُرهان</a>.
      </video>
      <p className="footnote">
        تعليق صوتي حقيقي وترجمة عربية ظاهرة داخل الفيديو، دون موسيقى أو صوت
        مستنسخ. البيانات اصطناعية؛ عينة التحدث المعروضة للتحقق الفني وليست
        تقييمًا للنطق أو الطلاقة. شهادة بُرهان توثّق الإتمام ولا تمثل اعتمادًا
        مهنيًا خارجيًا.
      </p>
      <div className="empty-actions">
        <a href="/burhan-official-demo.mp4" className="button primary">
          افتح الفيديو الرسمي مباشرة
          <ArrowLeft size={18} aria-hidden />
        </a>
        <Link href="/tracks" className="button">استعرض المسارات</Link>
        <a href="/burhan-official-ar.vtt" className="button" download>
          ملف الترجمة العربية
        </a>
      </div>
      <details className="demo-description">
        <summary>وصف نصي للجولة الرسمية</summary>
        <p>
          يبدأ بُرهان بسؤال إثبات المهارة قبل أول فرصة عمل، ثم يعرض المسارات
          السبعة ورحلة المهمة والتسليم والمستجد والتعديل. في التسويق تتغير
          الميزانية من 1000 إلى 700 دولار، ويولد Gemini سؤال متابعة مرتبطًا
          بالقرار. وفي الويب يُصلح نموذج تسجيل متجاوب وتُضاف متطلبات جديدة،
          مع معاينة وفحوص موضوعية.
        </p>
        <p>
          في الأمن السيبراني يربط المحلل سجلات اصطناعية ويكوّن خطًا زمنيًا
          ويراجع خطورة الحالة بعد أدلة جديدة. وتجمع الإنجليزية القراءة
          والكتابة والاستماع والتحدث؛ يتغير موعد الطلب وخيارات العميل، ويظهر
          تشغيل عينة صوت محلية مدتها 35 ثانية من القبول الفني السابق.
        </p>
        <p>
          تجمع التقارير النسختين والتبريرات والفروق والفحوص بصيغتي PDF وJSON.
          وتتاح شهادات إتمام فعلية في المسارات السبعة بعد استيفاء المتطلبات
          والتحقق الخادمي؛ يشمل ذلك Chromium معزولًا للويب وFFmpeg للصوت
          بموافقة صريحة. يعرض الفيديو شهادتي ويب وإنجليزية صادرتين فعليًا
          بعد حجب اسم المستفيد، مع التوقيع والختم الحاليين.
        </p>
        <p>
          الفحوص لا تثبت الهوية أو أصالة العمل أو مستوى CEFR، وتبقى الجودة
          المهنية للمراجعة البشرية. خدمة جهات التوظيف رؤية مستقبلية، وليست
          صلاحية مشاركة متاحة حاليًا.
        </p>
      </details>
      <h2>العروض السابقة — توثيق تطوّر المشروع</h2>
      <p className="muted">
        محفوظة بملفاتها وتعليقاتها وترجماتها الأصلية، من الأحدث إلى الأقدم.
        واجهاتها توثّق مراحل سابقة؛ العرض الرسمي أعلاه يعكس النسخة الحالية.
      </p>
      <h3 className="demo-history-title">العرض السابق — بُرهان 2.0</h3>
      <p className="muted">
        جولة بصوت بشري عبر أربعة مسارات عملية: التسويق الرقمي، وتطوير الويب،
        والإنجليزية المهنية، وتحليل البيانات. تسجيل حقيقي لواجهات الإصدار السابق
        ببيانات اصطناعية، من القرار الأول إلى المستجد وتقرير الأدلة.
      </p>
      <video
        controls
        preload="none"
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
      <h3 className="demo-history-title">العرض الأول — محاكاة التسويق الرقمي</h3>
      <p className="muted">
        تسجيل النسخة السابقة ببيانات رِواق الاصطناعية، مع سؤال Gemini حي
        موثق وتعليق صوتي وترجمة عربية. محفوظ هنا دون تغيير.
      </p>
      <video
        controls
        preload="none"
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
