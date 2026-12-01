import { z } from "zod";
import {
  sourceSchema,
  type Artifact,
  type ObjectiveCheck,
} from "../assessment/attempt";
export const mailFields = [
  { id: "subject", label: "Subject", min: 10, max: 120, rows: 2 },
  { id: "greeting", label: "Greeting", min: 3, max: 80, rows: 2 },
  { id: "body", label: "Email Body", min: 120, max: 2500, rows: 10 },
  { id: "closing", label: "Closing", min: 3, max: 120, rows: 3 },
] as const;
const optionsSchema = z
  .array(z.enum(["wait", "refund"]))
  .max(2)
  .refine((v) => new Set(v).size === v.length);
export function parseOptions(raw: string): ("wait" | "refund")[] | null {
  try {
    const parsed = optionsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
const text = (max: number) =>
  z
    .string()
    .max(max)
    .refine((s) => sourceSchema.safeParse(s).success);
export const emailDraftSchema = z
  .object({
    subject: text(120),
    greeting: text(80),
    body: text(2500),
    closing: text(120),
    orderId: text(40),
    deliveryDate: z.enum([
      "",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-07",
      "2026-12-08",
    ]),
    resolution: z.enum([
      "",
      "delivery-update",
      "wait-or-refund",
      "guaranteed-delivery",
    ]),
    options: z
      .string()
      .max(50)
      .refine((raw) => parseOptions(raw) !== null),
  })
  .strict();
export const englishArtifactSchema = z
  .object({ kind: z.literal("professional-email"), files: emailDraftSchema })
  .strict();
export const emptyEmail: Artifact = {
  kind: "professional-email",
  files: {
    subject: "",
    greeting: "",
    body: "",
    closing: "",
    orderId: "",
    deliveryDate: "",
    resolution: "",
    options: "[]",
  },
};

export function checkMail(
  artifact: Artifact,
  expected: { date: string; revised: boolean },
): ObjectiveCheck[] {
  const { files } = englishArtifactSchema.parse(artifact);
  const options = parseOptions(files.options)!;
  const results = [
    mailFields.every((f) => files[f.id].trim().length > 0),
    mailFields.every(
      (f) =>
        files[f.id].trim().length >= f.min &&
        files[f.id].trim().length <= f.max,
    ),
    files.orderId.trim() === "RW-2048",
    files.deliveryDate === expected.date,
    files.resolution ===
      (expected.revised ? "wait-or-refund" : "delivery-update"),
    expected.revised
      ? options.length === 2 &&
        options.includes("wait") &&
        options.includes("refund")
      : options.length === 0,
  ];
  return [
    "اكتمال أجزاء الرسالة الأربعة",
    "أطوال الحقول ضمن الحدود المعلنة",
    "مرجع الطلب المنظم",
    "موعد التسليم المنظم",
    "الإجراء المنظم",
    "خيارات العميل المنظمة",
  ].map((label, i) => ({
    id: ["parts", "lengths", "order", "date", "resolution", "options"][i],
    label,
    passed: results[i],
    detail:
      "فحص بنيوي أو قيمة منظمة؛ المعنى وتطابق البريد مع الحقائق للمراجع البشري.",
  }));
}
