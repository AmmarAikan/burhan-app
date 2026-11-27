import { GoogleGenAI } from "@google/genai";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { generateWithGemini } from "../src/lib/server/gemini";
import {
  firstDecisionSchema,
  secondDecisionSchema,
} from "../src/lib/validation";

async function main() {
  const model = process.argv[2];
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !model || !/^gemini-[a-z0-9.-]+$/.test(model))
    throw new Error("missing_configuration");
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { timeout: 15_000, retryOptions: { attempts: 1 } },
  });
  let available = false;
  const listed = await ai.models.list({ config: { pageSize: 100 } });
  for await (const item of listed)
    if (
      item.name === `models/${model}` &&
      item.supportedActions?.includes("generateContent")
    )
      available = true;
  if (!available) throw new Error("model_not_listed");
  const first = firstDecisionSchema.parse({
    allocation: { search: 450, social: 350, email: 200 },
    rationale:
      "اخترت البحث لاستهداف نية شراء واضحة، وأبقيت البريد لأنه أقل تكلفة شراء تاريخية مع تنويع القنوات.",
  });
  const cases = [
    {
      name: "normal",
      first,
      second: secondDecisionSchema.parse({
        allocation: { search: 400, social: 200, email: 100 },
        rationale:
          "التزمت بسقف البريد الجديد وقللت إنفاق التواصل، مع الحفاظ على البحث وسأتابع تكلفة الشراء قبل التوسع.",
      }),
    },
    {
      name: "boundary",
      first: firstDecisionSchema.parse({
        ...first,
        allocation: { search: 500, social: 250, email: 250 },
      }),
      second: secondDecisionSchema.parse({
        allocation: { search: 500, social: 200, email: 0 },
        rationale:
          "أوقفت البريد مؤقتًا لاختبار القنوات الأخرى، وأبقيت البحث عند سقفه وسأقارن النتائج مع محدودية العينة.",
      }),
    },
  ];
  const results = [];
  for (const input of cases) {
    const started = Date.now();
    const question = await generateWithGemini(
      { first: input.first, second: input.second },
      { apiKey, model },
    );
    results.push({
      case: input.name,
      input: { first: input.first, second: input.second },
      question,
      elapsedMs: Date.now() - started,
      structuredOutputValid: true,
    });
  }
  if (results[0].question.question === results[1].question.question)
    throw new Error("repeated_question");
  // Change only the model line. Preserve the user's key and other environment settings.
  const original = await readFile(".env.local", "utf8");
  const updated = /^GEMINI_MODEL=.*$/m.test(original)
    ? original.replace(/^GEMINI_MODEL=.*$/m, `GEMINI_MODEL=${model}`)
    : `${original}\nGEMINI_MODEL=${model}\n`;
  await writeFile(".env.local", updated, "utf8");
  await mkdir("docs", { recursive: true });
  const evidence = {
    verifiedAt: new Date().toISOString(),
    model,
    transport: "@google/genai models.generateContent on Node backend",
    listedForKey: true,
    results,
  };
  await writeFile(
    "docs/GEMINI_VERIFICATION.json",
    JSON.stringify(evidence, null, 2) + "\n",
    "utf8",
  );
  console.log(JSON.stringify(evidence));
}

main().catch((error) => {
  // Print only a bounded code, never error.message from an API provider.
  console.log(
    JSON.stringify({
      ok: false,
      status: typeof error?.status === "number" ? error.status : null,
      type: error?.name ?? "Error",
    }),
  );
  process.exitCode = 1;
});
