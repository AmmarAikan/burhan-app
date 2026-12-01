import { createAssessment, type Artifact } from "../src/lib/assessment/attempt";
import {
  uiuxTask,
  emptyUiux,
  commitDesign,
  uiuxAttemptSchema,
  type FlowNode,
  type Widget,
} from "../src/lib/uiux-task/task";
export const uiuxReason =
  "قللت العبء وربطت الخطأ بالحقل مع إبقاء التأكيد ظاهرًا؛ أختبر هذه الافتراضات مع مستخدمين حقيقيين.";
export const uiuxFlow: FlowNode[] = [
  {
    id: "start",
    kind: "start",
    label: "فتح الفعالية",
    next: "form",
    alternate: "",
  },
  {
    id: "form",
    kind: "step",
    label: "إدخال بيانات التسجيل",
    next: "check",
    alternate: "",
  },
  {
    id: "check",
    kind: "decision",
    label: "التحقق من البيانات",
    next: "done",
    alternate: "retry",
  },
  {
    id: "retry",
    kind: "error",
    label: "تصحيح الحقل وإعادة المحاولة",
    next: "form",
    alternate: "",
  },
  {
    id: "done",
    kind: "success",
    label: "تأكيد التسجيل",
    next: "",
    alternate: "",
  },
];
const widget = (
  id: string,
  type: Widget["type"],
  label: string,
  patch: Partial<Widget> = {},
): Widget => ({
  id,
  type,
  label,
  required: false,
  inputType: "text",
  width: "full",
  height: "compact",
  forField: "",
  ...patch,
});
export const uiuxWidgets: Widget[] = [
  widget("title", "heading", "ملتقى التعلم"),
  widget("intro", "text", "فعالية افتراضية للتعلم وتبادل الخبرات"),
  widget("name", "input", "الاسم", { required: true, width: "half" }),
  widget("email", "input", "البريد", {
    required: true,
    inputType: "email",
    width: "half",
  }),
  widget("updates", "checkbox", "تلقي تذكير بالفعالية"),
  widget("submit", "button", "إرسال"),
  widget("error", "error", "راجع بيانات البريد", { forField: "email" }),
  widget("success", "success", "تم استلام التسجيل"),
];
export function designFixture(revised = false): Artifact {
  const nodes = structuredClone(uiuxFlow),
    elements = structuredClone(uiuxWidgets);
  if (revised) {
    nodes.splice(4, 0, {
      id: "review",
      kind: "step",
      label: "مراجعة التفاصيل قبل التأكيد",
      next: "done",
      alternate: "",
    });
    nodes[2].next = "review";
    for (const w of elements) {
      w.height = "comfortable";
      w.width = "full";
    }
    elements[5].label = "تأكيد التسجيل في الفعالية";
    elements[6].label =
      "أدخل بريدًا صحيحًا مثل name@example.test ثم أعد المحاولة";
  }
  return {
    kind: "uiux-design",
    files: {
      analysis: JSON.stringify([
        {
          id: "issue1",
          priority: 1,
          problem: "الحقول الإضافية ورسالة الخطأ المبهمة تعوق الإكمال.",
          evidence: revised ? ["E2", "E4", "N1", "N2"] : ["E2", "E4"],
          need: "يحتاج المستخدم إلى تسجيل قصير وفهم ما يجب تصحيحه.",
          proposal: "أطلب الاسم والبريد فقط وأربط التوضيح بحقل البريد.",
          assumption:
            "أختبر مع مستخدمين حقيقيين إن كانت الحقول المختارة كافية ومفهومة.",
        },
      ]),
      flow: JSON.stringify(nodes),
      wireframe: JSON.stringify(elements),
      mobileColumns: revised ? "1" : "2",
      explanation: revised
        ? uiuxReason + " أضفت مراجعة وربطت N1 وN2 بالتخطيط واللمس والرسالة."
        : uiuxReason,
    },
  };
}
export function completedUiux(id = "77777777-7777-4777-8777-777777777777") {
  const at = (n: number) => `2026-12-01T10:0${n}:00.000Z`;
  let a = createAssessment(uiuxTask, emptyUiux, id, at(0));
  for (const [index, revised] of [false, true].entries()) {
    const draft = designFixture(revised);
    a = uiuxAttemptSchema.parse({
      ...a,
      draft,
      rationale: draft.files.explanation,
    });
    a = commitDesign(a, draft, at(index * 2 + 1), at(index * 2 + 2));
  }
  return a;
}
