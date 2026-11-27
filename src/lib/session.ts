import { z } from "zod";
import { interviewQuestionSchema, validateModelQuestion } from "./interview";
import {
  draftSchema,
  emptyDraft,
  explanationSchema,
  firstDecisionSchema,
  secondDecisionSchema,
} from "./validation";

export const STORAGE_KEY = "burhan:simulation:v1";
export const steps = [
  "brief",
  "initial",
  "revised",
  "interview",
  "report",
] as const;
export type Step = (typeof steps)[number];

export const sessionSchema = z
  .object({
    version: z.literal(1),
    step: z.enum(steps),
    drafts: z.object({ initial: draftSchema, revised: draftSchema }).strict(),
    first: firstDecisionSchema.nullable(),
    second: secondDecisionSchema.nullable(),
    question: interviewQuestionSchema.nullable(),
    answer: z.string().max(600),
    completedAt: z.iso.datetime().nullable(),
  })
  .strict()
  .superRefine((session, ctx) => {
    const index = steps.indexOf(session.step);
    if (index >= 2 && !session.first)
      ctx.addIssue({ code: "custom", message: "Missing initial decision" });
    if (index >= 3 && !session.second)
      ctx.addIssue({ code: "custom", message: "Missing revised decision" });
    if (session.question && session.first && session.second) {
      try {
        const { question, evidence_ids, question_type } = session.question;
        validateModelQuestion(
          { question, evidence_ids, question_type },
          { first: session.first, second: session.second },
        );
      } catch {
        ctx.addIssue({ code: "custom", message: "Invalid question evidence" });
      }
    }
    if (
      session.step === "report" &&
      (!session.question ||
        !explanationSchema.safeParse(session.answer).success ||
        !session.completedAt)
    )
      ctx.addIssue({ code: "custom", message: "Incomplete report" });
  });
export type Session = z.infer<typeof sessionSchema>;
export const createSession = (): Session => ({
  version: 1,
  step: "brief",
  drafts: { initial: emptyDraft(), revised: emptyDraft() },
  first: null,
  second: null,
  question: null,
  answer: "",
  completedAt: null,
});
