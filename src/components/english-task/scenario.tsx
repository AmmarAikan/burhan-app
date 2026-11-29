import { englishTask } from "@/lib/english-task/task";
import styles from "./english.module.css";
export function EnglishScenario() {
  const data = englishTask.scenarioData;
  return (
    <section
      className={styles.scenario}
      aria-labelledby="english-scenario-title"
    >
      <h2 id="english-scenario-title">بيانات المهمة الاصطناعية</h2>
      <p>
        أنت ضمن فريق خدمة العملاء في <bdi>{data.company}</bdi>. العميل{" "}
        <bdi>{data.customer}</bdi> يستفسر عن الطلب <bdi>{data.orderId}</bdi>.
      </p>
      <h3>رسالة العميل الأصلية</h3>
      <blockquote dir="ltr" lang="en">
        {data.originalEmail}
      </blockquote>
      <dl>
        <dt>حالة الطلب الأولى</dt>
        <dd dir="ltr" lang="en">
          {data.orderStatus}
        </dd>
        <dt>الموعد المتوقع أولًا</dt>
        <dd>
          <bdi>{data.deliveryDate}</bdi> — تقديري
        </dd>
        <dt>سياسة الشركة</dt>
        <dd dir="ltr" lang="en">
          {data.policy}
        </dd>
      </dl>
    </section>
  );
}
