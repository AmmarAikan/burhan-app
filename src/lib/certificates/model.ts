import { z } from "zod";

export const certificateNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .refine((s) => !/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/.test(s));
export const certificateRecordSchema = z
  .object({
    schemaVersion: z.literal(1),
    id: z.uuid(),
    ownerUid: z.string().min(1).max(128),
    displayNameSnapshot: certificateNameSchema,
    trackNameSnapshot: z.string().min(1).max(120),
    trackId: z.string().min(1),
    trackVersion: z.number().int().positive(),
    scope: z.literal("track"),
    requiredTaskReferences: z
      .array(
        z.object({
          taskId: z.string(),
          taskVersion: z.number().int().positive(),
        }),
      )
      .min(1),
    completionReferences: z
      .array(
        z.object({
          attemptId: z.string(),
          revision: z.number().int().positive(),
          digest: z.string().regex(/^[a-f0-9]{64}$/),
        }),
      )
      .min(1),
    issuedAt: z.iso.datetime(),
    policyVersion: z.string().min(1),
  })
  .strict();
export const demoCertificateSchema = z
  .object({
    demo: z.literal(true),
    id: z.literal("DEMO-B13-20261204"),
    issuedAt: z.literal("2026-12-04T00:00:00.000Z"),
    displayName: z
      .string()
      .trim()
      .min(1)
      .max(200)
      .refine(
        (s) => !/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/.test(s),
        "احذف محارف التحكم من الاسم.",
      ),
    trackName: z.string().min(1).max(120),
    scope: z.enum(["task", "track"]),
  })
  .strict();
export type DemoCertificate = z.infer<typeof demoCertificateSchema>;
export type CertificateRecord = z.infer<typeof certificateRecordSchema>;
export const certificateViewSchema = certificateRecordSchema.omit({
  ownerUid: true,
});
export type CertificateView = z.infer<typeof certificateViewSchema>;
export function makeDemoCertificate(
  displayName: string,
  trackName: string,
  scope: "task" | "track" = "task",
): DemoCertificate {
  return demoCertificateSchema.parse({
    demo: true,
    id: "DEMO-B13-20261204",
    issuedAt: "2026-12-04T00:00:00.000Z",
    displayName,
    trackName,
    scope,
  });
}
