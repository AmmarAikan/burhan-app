import { CHANNELS, changes, total } from "./scenario";
import {
  fallbackQuestion,
  buildInterviewContext,
  type InterviewQuestion,
} from "./interview";
import {
  explanationSchema,
  firstDecisionSchema,
  secondDecisionSchema,
  type Decision,
} from "./validation";
import type { Session } from "./session";

export type Report = {
  first: Decision;
  second: Decision;
  question: InterviewQuestion;
  answer: string;
  completedAt: string;
};

export function completedReport(session: Session): Report | null {
  if (
    session.step !== "report" ||
    !session.first ||
    !session.second ||
    !session.question ||
    !session.completedAt
  )
    return null;
  return {
    first: session.first,
    second: session.second,
    question: session.question,
    answer: session.answer,
    completedAt: session.completedAt,
  };
}

export function reportFacts(report: Report) {
  const delta = changes(report.first.allocation, report.second.allocation);
  const context = buildInterviewContext({
    first: report.first,
    second: report.second,
  });
  const checks = [
    {
      label: "إجمالي القرار الأول يساوي 1000 دولار",
      passed: total(report.first.allocation) === 1000,
    },
    {
      label: "مبالغ القرار الأول أعداد صحيحة وغير سالبة",
      passed: Object.values(report.first.allocation).every(
        (value) => Number.isInteger(value) && value >= 0,
      ),
    },
    {
      label: "سقوف القنوات في القرار الأول محترمة",
      passed: CHANNELS.every(
        (channel) => report.first.allocation[channel.id] <= channel.initialCap,
      ),
    },
    {
      label: "التبرير الأول بين 40 و600 حرف",
      passed: explanationSchema.safeParse(report.first.rationale).success,
    },
    {
      label: "إجمالي القرار المعدّل يساوي 700 دولار",
      passed: total(report.second.allocation) === 700,
    },
    {
      label: "مبالغ القرار المعدّل أعداد صحيحة وغير سالبة",
      passed: Object.values(report.second.allocation).every(
        (value) => Number.isInteger(value) && value >= 0,
      ),
    },
    {
      label: "سقوف القنوات المعدّلة محترمة؛ البريد لا يتجاوز 100",
      passed: CHANNELS.every(
        (channel) => report.second.allocation[channel.id] <= channel.revisedCap,
      ),
    },
    {
      label: "تبرير التعديل بين 40 و600 حرف",
      passed: explanationSchema.safeParse(report.second.rationale).success,
    },
    {
      label: "إجابة المتابعة بين 40 و600 حرف",
      passed: explanationSchema.safeParse(report.answer).success,
    },
    {
      label: "معرفات أدلة السؤال موجودة في سجل المحاكاة",
      passed: report.question.evidence_ids.every((id) =>
        context.evidence.some((item) => item.id === id),
      ),
    },
  ];
  return {
    delta,
    checks,
    cited: context.evidence.filter((item) =>
      report.question.evidence_ids.includes(item.id),
    ),
  };
}

const sampleFirst = firstDecisionSchema.parse({
  allocation: { search: 450, social: 350, email: 200 },
  rationale:
    "اخترت البحث للوصول إلى جمهور ذي نية شراء، وأبقيت البريد لقلة تكلفة الشراء التاريخية مع تنويع الإنفاق على القنوات.",
});
const sampleSecond = secondDecisionSchema.parse({
  allocation: { search: 400, social: 200, email: 100 },
  rationale:
    "التزمت بسقف البريد الجديد وقللت التواصل لأنه الأعلى تكلفة شراء تاريخية، وسأقيس النتائج قبل زيادة الإنفاق على أي قناة.",
});
export const sampleReport: Report = {
  first: sampleFirst,
  second: sampleSecond,
  question: {
    ...fallbackQuestion({ first: sampleFirst, second: sampleSecond }, "sample"),
    generatedAt: "2026-11-27T09:00:00.000Z",
  },
  answer:
    "سأقارن تكلفة الشراء وحجم المشتريات خلال فترة محددة، مع الانتباه لاختلاف الجمهور وحجم العينة قبل نسبة النتائج لتغيير الإنفاق وحده.",
  completedAt: "2026-11-27T09:05:00.000Z",
};
