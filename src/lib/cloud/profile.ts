import { z } from "zod";
export const profilePreference = z.enum([
  "candidate",
  "learner",
  "company-representative",
]);
export const profileSchema = z
  .object({
    schemaVersion: z.literal(1),
    uid: z.string().min(1).max(128),
    displayName: z.string().max(200),
    photoURL: z.string().max(2000),
    email: z.string().max(320),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
    preference: profilePreference,
  })
  .strict();
export type Profile = z.infer<typeof profileSchema>;
