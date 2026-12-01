import "server-only";
import {
  fourAttemptSchema,
  listeningAnswersSchema,
  listeningQuestions,
  score,
  type FourAttempt,
} from "./task";

// Intentionally server-only: neither this transcript nor the answer key is a client import.
export const listeningUpdate = {
  transcript:
    "Quick update on order RW-2048. The parcel won’t arrive on December 3. The new estimated delivery date is December 7. Alex can wait for delivery or request a full refund. Please ask which option works best.",
  estimatedDate: "2026-12-07",
  options: ["wait", "refund"] as const,
};
export function listeningOutcomes(answers: unknown) {
  const a = listeningAnswersSchema.parse(answers);
  return [
    a.date === "December 7",
    a.wait === "Yes",
    a.refund === "Full refund",
  ];
}
export function validateFourServer(raw: unknown): FourAttempt {
  const a = fourAttemptSchema.parse(raw);
  if (
    a.listening &&
    listeningQuestions.some(
      (q) =>
        !(q.options as readonly string[]).includes(a.listening!.answers[q.id]),
    )
  )
    throw new Error("إجابات استماع غير مكتملة.");
  if (
    a.listening &&
    (JSON.stringify(a.listening.update) !== JSON.stringify(listeningUpdate) ||
      JSON.stringify(a.listening.result.outcomes) !==
        JSON.stringify(listeningOutcomes(a.listening.answers)))
  )
    throw new Error("نتائج الاستماع أو بيانات المستجد غير مطابقة.");
  return a;
}
export function submitListening(raw: unknown, at: string) {
  const a = validateFourServer(raw);
  at = [at, a.writing.artifacts[0]?.savedAt ?? ""].sort().at(-1)!;
  if (a.phase !== "listening")
    throw new Error("الاستماع غير متاح في هذه المرحلة.");
  if (
    listeningQuestions.some(
      (q) => !(q.options as readonly string[]).includes(a.listeningDraft[q.id]),
    )
  )
    throw new Error("أجب عن أسئلة الاستماع الثلاثة.");
  return fourAttemptSchema.parse({
    ...a,
    phase: "revised-writing",
    listening: {
      answers: structuredClone(a.listeningDraft),
      result: score(listeningOutcomes(a.listeningDraft), at),
      update: listeningUpdate,
    },
  });
}
