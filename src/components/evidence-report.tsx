import Link from "next/link";
import { ReportDownload } from "./assessment/evidence-parts";
import {
  CheckCircle2,
  CircleDashed,
  ArrowLeft,
  FileCheck2,
} from "lucide-react";
import { CHANNELS, SCENARIO, money, number } from "@/lib/scenario";
import { reportFacts, type Report } from "@/lib/report";
import { ScenarioTable } from "./scenario-table";

export function EvidenceReport({
  report,
  reviewer = false,
  sample = false,
}: {
  report: Report;
  reviewer?: boolean;
  sample?: boolean;
}) {
  const { delta, checks, cited } = reportFacts(report);
  return (
    <article className="report" aria-label="تقرير أدلة المحاكاة">
      {sample ? (
        <div className="notice amber">
          <strong>بيانات تجريبية — مثال ثابت للعرض.</strong>
          <p>
            هذه القرارات والإجابة أُعدّت لتوضيح التقرير، ولا تمثل مرشحًا حقيقيًا أو
            استدعاءً حيًا للذكاء الاصطناعي.
          </p>
        </div>
      ) : null}
      <header className="report-heading">
        <div>
          <div className="section-number">
            <FileCheck2 size={18} aria-hidden />
            {reviewer ? "منظور المراجع" : "اكتملت المحاكاة"}
          </div>
          <h1>
            {reviewer
              ? "الأدلة أمامك. المراجعة لك."
              : "هذه قراراتك، وهذه أدلتها."}
          </h1>
          <p className="muted">
            {SCENARIO.role} · {SCENARIO.company} · حالة اصطناعية
          </p>
        </div>
        {!sample ? (
          <Link
            className="button"
            href={reviewer ? "/simulation/classic" : "/review"}
          >
            {reviewer ? "منظور المرشح" : "معاينة مسؤول التوظيف"}
            <ArrowLeft size={17} aria-hidden />
          </Link>
        ) : (
          <Link className="button primary" href="/simulation">
            جرّب المحاكاة بنفسك <ArrowLeft size={17} aria-hidden />
          </Link>
        )}
      </header>
      <ReportDownload
        report={{
          ...report,
          sample,
          complete: true,
          trackId: "marketing",
          taskId: "marketing-classic",
          facts: reportFacts(report),
        }}
        filename={`burhan-marketing-${sample ? "sample" : report.completedAt.replaceAll(":", "-")}.json`}
      />
      <div className="report-summary">
        <div>
          <span>الميزانية الأولى</span>
          <strong dir="ltr">
            1,000 <small>$</small>
          </strong>
        </div>
        <div>
          <span>الميزانية المعدّلة</span>
          <strong dir="ltr">
            700 <small>$</small>
          </strong>
        </div>
        <div>
          <span>الفحص الموضوعي</span>
          <strong className="summary-text">
            {checks.every((item) => item.passed)
              ? "اجتاز فحص القواعد"
              : "تحتاج البيانات إلى فحص"}
          </strong>
        </div>
        <div>
          <span>التقدير المهني</span>
          <strong className="summary-text muted">بحاجة لمراجعة بشرية</strong>
        </div>
      </div>
      <section className="report-section">
        <div className="section-title">
          <span>01</span>
          <h2>ما المعلومات التي كانت متاحة؟</h2>
        </div>
        <p className="muted">
          مهمتك توزيع 1000 دولار على القنوات الثلاث؛ سقف البحث والتواصل 500 لكل
          منهما، وسقف البريد 250 دولارًا.
        </p>
        <ScenarioTable />
        <p className="footnote">
          تكاليف الشراء تاريخية وإرشادية؛ لا تكفي لتوقع مشتريات مستقبلية مؤكدة.
        </p>
        <div className="event-inline">
          <strong>المستجد المهني</strong>
          <p>{SCENARIO.event}</p>
        </div>
      </section>
      <section className="report-section">
        <div className="section-title">
          <span>02</span>
          <h2>كيف تغيّر القرار؟</h2>
        </div>
        <div
          className="table-scroll"
          role="region"
          aria-label="مقارنة القرارين"
          tabIndex={0}
        >
          <table className="data-table comparison-table">
            <caption>التوزيع قبل المستجد وبعده — جميع القيم بالدولار</caption>
            <thead>
              <tr>
                <th scope="col">القناة</th>
                <th scope="col">القرار الأول</th>
                <th scope="col">القرار المعدّل</th>
                <th scope="col">الفرق</th>
              </tr>
            </thead>
            <tbody>
              {CHANNELS.map((channel) => (
                <tr key={channel.id} data-testid={`report-${channel.id}`}>
                  <th scope="row">
                    <span
                      className="channel-dot"
                      style={{ background: channel.color }}
                    />
                    {channel.name}
                  </th>
                  <td>{number(report.first.allocation[channel.id])}</td>
                  <td>{number(report.second.allocation[channel.id])}</td>
                  <td>
                    <span className="delta" dir="ltr">
                      {delta[channel.id] > 0 ? "+" : ""}
                      {number(delta[channel.id])}
                    </span>
                  </td>
                </tr>
              ))}
              <tr className="total-row">
                <th scope="row">الإجمالي</th>
                <td>1,000</td>
                <td>700</td>
                <td dir="ltr">−300</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="rationales">
          <div>
            <h3>تبرير القرار الأول</h3>
            <p className="candidate-text" data-testid="report-rationale-first">
              {report.first.rationale}
            </p>
          </div>
          <div>
            <h3>تبرير التعديل</h3>
            <p className="candidate-text" data-testid="report-rationale-second">
              {report.second.rationale}
            </p>
          </div>
        </div>
      </section>
      <section className="report-section">
        <div className="section-title">
          <span>03</span>
          <h2>السؤال وما وراءه</h2>
        </div>
        <p
          className={
            report.question.source === "gemini"
              ? "source-label live"
              : "source-label"
          }
        >
          {report.question.source === "gemini"
            ? "سؤال مخصص — مولّد حيًا بواسطة Gemini"
            : "سؤال احتياطي — خدمة الذكاء الاصطناعي غير متاحة"}
        </p>
        <blockquote className="interview-question">
          {report.question.question}
        </blockquote>
        <h3>الأدلة المشار إليها في السؤال</h3>
        <ul className="evidence-list">
          {cited.map((item) => (
            <li key={item.id}>
              <span>
                {item.label}: <b>{item.value}</b>
              </span>
              <code dir="ltr">{item.id}</code>
            </li>
          ))}
        </ul>
        <p className="footnote">
          تطابق المعرفات يثبت وجود المرجع في السجل؛ دقة الاستدلال وجودة السؤال
          تحتاجان مراجعة بشرية.
        </p>
        <h3 className="answer-title">إجابة المرشح</h3>
        <p className="candidate-text" data-testid="report-answer">
          {report.answer}
        </p>
      </section>
      <section className="report-section">
        <div className="section-title">
          <span>04</span>
          <h2>نتائج التحقق</h2>
        </div>
        <p className="muted">
          فحوص حسابية ونصية حتمية؛ لا تمثل درجة كفاءة مهنية.
        </p>
        <ul className="check-list">
          {checks.map((item) => (
            <li key={item.label} className={item.passed ? "passed" : "failed"}>
              {item.passed ? (
                <CheckCircle2 size={18} aria-hidden />
              ) : (
                <CircleDashed size={18} aria-hidden />
              )}
              <span>{item.label}</span>
              <strong>{item.passed ? "اجتاز" : "لم يجتز"}</strong>
            </li>
          ))}
        </ul>
      </section>
      <section className="report-section review-section">
        <div className="section-title">
          <span>05</span>
          <h2>ما الذي يحتاج مراجعة بشرية؟</h2>
        </div>
        <ul className="human-list">
          <li>
            <CircleDashed size={18} aria-hidden />
            <div>
              <h3>منطق اختيار القنوات</h3>
              <p>
                هل يفسّر التبرير المفاضلة بين تكلفة الشراء والقيود دون افتراض
                نتائج مؤكدة؟
              </p>
            </div>
          </li>
          <li>
            <CircleDashed size={18} aria-hidden />
            <div>
              <h3>التكيّف مع المستجد</h3>
              <p>هل يرتبط تغيير التوزيع بالقيد الجديد وبأولويات مهنية واضحة؟</p>
            </div>
          </li>
          <li>
            <CircleDashed size={18} aria-hidden />
            <div>
              <h3>خطة قياس الأثر</h3>
              <p>هل تحدد إجابة المتابعة قياسًا مناسبًا وحدودًا لتفسير النتيجة؟</p>
            </div>
          </li>
        </ul>
      </section>
      <div className="notice trust-notice">
        <strong>{SCENARIO.trust}.</strong>
        <p>
          هوية المرشح ونزاهة أدائه غير متحقق منهما. السجل محلي وقابل للتعديل في
          المتصفح، ولا توجد مصادقة مستقلة أو درجة كفاءة نهائية أو قرار توظيف
          آلي. مشاركة تقرير مرشح بين أجهزة مختلفة غير مدعومة في هذا الإصدار.
        </p>
      </div>
      <p className="footnote report-end">
        {sample
          ? "مثال توضيحي ثابت"
          : "وقت إتمام المحاكاة (من ساعة جهاز المرشح)"}
        :{" "}
        <time dateTime={report.completedAt}>
          {new Intl.DateTimeFormat("ar-SA", {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "Asia/Riyadh",
            calendar: "gregory",
          }).format(new Date(report.completedAt))}
        </time>{" "}
        · مجموع خفض الميزانية: <bdi>{money(300)}</bdi>
      </p>
    </article>
  );
}
