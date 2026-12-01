import {
  createFour,
  lockReading,
  lockWriting,
  attachSpeaking,
  finishFour,
  fourAttemptSchema,
  type FourAttempt,
} from "../src/lib/english-four/task";
import type { Artifact } from "../src/lib/assessment/attempt";
export const initialMail: Artifact = {
  kind: "professional-email",
  files: {
    subject: "Update on your order RW-2048",
    greeting: "Dear Alex,",
    body: "I am sorry for the inconvenience caused by the delay to order RW-2048. Your parcel is in transit and delayed at the sorting hub. We currently estimate delivery on December 3, 2026; this is an estimate, not a guarantee. Please reply in this same email thread if you need an update.",
    closing: "Kind regards,\nRiwaq Home Customer Service",
    orderId: "RW-2048",
    deliveryDate: "2026-12-03",
    resolution: "delivery-update",
    options: "[]",
  },
};
export const revisedMail: Artifact = {
  kind: "professional-email",
  files: {
    ...initialMail.files,
    body: "I am sorry for the further inconvenience. Order RW-2048 will not arrive on December 3. The new estimated delivery date is December 7, 2026; we cannot guarantee arrival. You may wait for delivery or request a full refund. Which option works best for you? Please reply in this same email thread with your preference.",
    deliveryDate: "2026-12-07",
    resolution: "wait-or-refund",
    options: '["wait","refund"]',
  },
};
export const reasoning =
  "أربط الرسالة بالحقائق المعروفة والسياسة دون ضمان وصول أو اختلاق تعويضات.";
export const testUpdate = {
  transcript:
    "Quick update on order RW-2048. The parcel won’t arrive on December 3. The new estimated delivery date is December 7. Alex can wait for delivery or request a full refund. Please ask which option works best.",
  estimatedDate: "2026-12-07",
  options: ["wait", "refund"],
};
const at = (n: number) => `2026-12-01T10:0${n}:00.000Z`;
export function listeningPrefix(
  id = "88888888-8888-4888-8888-888888888888",
): FourAttempt {
  let a = createFour(id, at(0));
  a = lockReading(
    {
      ...a,
      readingDraft: {
        order: "RW-2048",
        date: "December 3, 2026",
        followup: "Reply in the same email thread",
      },
    },
    at(1),
  );
  return lockWriting(
    {
      ...a,
      writing: { ...a.writing, draft: initialMail, rationale: reasoning },
    },
    initialMail,
    at(2),
    at(3),
  );
}
export function completedFour(id?: string): FourAttempt {
  let a = listeningPrefix(id);
  const answers = { date: "December 7", wait: "Yes", refund: "Full refund" };
  a = fourAttemptSchema.parse({
    ...a,
    phase: "revised-writing",
    listeningDraft: answers,
    listening: {
      answers,
      result: {
        correct: 3,
        total: 3,
        outcomes: [true, true, true],
        submittedAt: at(4),
      },
      update: testUpdate,
    },
  });
  a = lockWriting(
    {
      ...a,
      writing: { ...a.writing, draft: revisedMail, rationale: reasoning },
    },
    revisedMail,
    at(5),
    at(6),
  );
  return finishFour(
    attachSpeaking(a, {
      id: "99999999-9999-4999-8999-999999999999",
      duration: 45,
      bytes: 1440044,
      format: "wav",
      mime: "audio/wav",
      sha256: "0".repeat(64),
      savedAt: at(7),
      storage: "local-only",
      humanReview: "pending",
    }),
  );
}
