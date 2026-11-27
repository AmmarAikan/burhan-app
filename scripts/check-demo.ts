import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import {
  validateModelQuestion,
  interviewQuestionSchema,
} from "../src/lib/interview";
import { sampleReport } from "../src/lib/report";

async function main() {
  const evidence = JSON.parse(
    await readFile("docs/DEMO_VERIFICATION.json", "utf8"),
  );
  const question = interviewQuestionSchema.parse(evidence.question);
  const { question: text, evidence_ids, question_type } = question;
  validateModelQuestion(
    { question: text, evidence_ids, question_type },
    { first: sampleReport.first, second: sampleReport.second },
  );
  const bytes = await readFile("public/burhan-demo.webm");
  const hash = createHash("sha256").update(bytes).digest("hex");
  if (
    question.source !== "gemini" ||
    hash !== evidence.sha256 ||
    evidence.runtimeErrors !== 0 ||
    evidence.objectiveChecksPassed !== 10 ||
    new URL(evidence.sourceURL).protocol !== "https:"
  )
    throw new Error("Demo evidence validation failed");
  console.log(
    JSON.stringify({
      ok: true,
      bytes: bytes.length,
      sha256: hash,
      liveQuestionValidated: true,
      recordedAt: evidence.recordedAt,
    }),
  );
}
main().catch(() => {
  console.error("Demo evidence validation failed");
  process.exitCode = 1;
});
