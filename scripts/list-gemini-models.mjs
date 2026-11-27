import { GoogleGenAI } from "@google/genai";

if (!process.env.GEMINI_API_KEY) {
  console.log(JSON.stringify({ ok: false, reason: "missing_key" }));
  process.exit(1);
}
try {
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: { timeout: 15_000 },
  });
  const models = [];
  const page = await ai.models.list({ config: { pageSize: 100 } });
  for await (const model of page) {
    if (model.supportedActions?.includes("generateContent"))
      models.push({ name: model.name, displayName: model.displayName });
  }
  console.log(JSON.stringify({ ok: true, models }));
} catch (error) {
  // Provider messages and request objects can contain secrets. Never print them.
  console.log(
    JSON.stringify({
      ok: false,
      status: error?.status ?? null,
      reason: "provider_unavailable",
    }),
  );
  process.exitCode = 1;
}
