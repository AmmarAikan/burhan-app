import "server-only";
import type { CaseChange, CaseKey } from "./cases";

export const caseChanges: Record<CaseKey["caseId"], CaseChange> = {
  riwaq: {
    budget: 700,
    channel: "email",
    cap: 100,
    message:
      "قلّصت الإدارة ميزانية إطلاق المتجر إلى 700 دولار، وأصبح سقف البريد 100 دولار بسبب محدودية الجمهور المتاح.",
  },
  madar: {
    budget: 840,
    channel: "search",
    cap: 120,
    message:
      "خُفّضت ميزانية حملة الاشتراكات إلى 840 دولارًا، وأصبح سقف البحث 120 دولارًا بعد تضييق قائمة الكلمات المتاحة.",
  },
  siraj: {
    budget: 980,
    channel: "social",
    cap: 140,
    message:
      "خُفّضت ميزانية حملة متابعة السلة إلى 980 دولارًا، وأصبح سقف التواصل 140 دولارًا بعد تقلص جمهور إعادة الاستهداف.",
  },
};
