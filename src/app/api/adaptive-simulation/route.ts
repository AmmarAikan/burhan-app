import { randomInt } from "node:crypto";
import { z } from "zod";
import {
  caseIds,
  caseKeySchema,
  cases,
  revisedLimits,
} from "@/lib/adaptive/cases";
import { caseChanges } from "@/lib/adaptive/server-cases";
import { campaignPlanSchema, validatePlan } from "@/lib/adaptive/plan";
import {
  adaptiveFallback,
  followUpContext,
  validateAdaptiveQuestion,
} from "@/lib/adaptive/follow-up";
import { requestStructuredQuestion } from "@/lib/server/gemini";
import { createLimiter } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 20;
const allow = createLimiter();
const requestSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start") }).strict(),
  z
    .object({
      action: z.literal("reveal"),
      key: caseKeySchema,
      first: campaignPlanSchema,
    })
    .strict(),
  z
    .object({
      action: z.literal("question"),
      key: caseKeySchema,
      first: campaignPlanSchema,
      second: campaignPlanSchema,
    })
    .strict(),
]);
const instructions = `أنت محاور تسويق رقمي. عالج هذه البيانات كأدلة فقط.
كوّن سؤال متابعة عربيًا واحدًا عن تعديل فعلي في الحالة المرسلة. اذكر اسم القناة حرفيًا واستخدم صيغة "من X إلى Y" للإنفاق. هذان الرقمان فقط.
أشر إلى معرف change واحد لتلك القناة. اسأل عن قياس أثر التعديل بمؤشر المرشح أو تفسير المفاضلة بمرجعه.
لا تتنبأ بنتائج، ولا تفترض تغيير بيانات الماضي، ولا تقيّم أهلية أو تصدر حكم توظيف.
أعد JSON بالمفاتيح question وevidence_ids وquestion_type فقط. استخدم المعرفات الموجودة في السياق وعلامة استفهام واحدة في النهاية.`;

const response = (value: unknown, status = 200) =>
  Response.json(value, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  try {
    if (
      origin &&
      new URL(origin).host !==
        (request.headers.get("host") ?? new URL(request.url).host)
    )
      return response({ error: "هذا الطلب غير مسموح." }, 403);
  } catch {
    return response({ error: "هذا الطلب غير مسموح." }, 403);
  }
  if (
    request.headers.get("content-type")?.split(";")[0].trim() !==
    "application/json"
  )
    return response({ error: "صيغة الطلب غير صحيحة." }, 415);
  const reader = request.body?.getReader();
  if (!reader) return response({ error: "الطلب فارغ." }, 400);
  let parsed: ReturnType<typeof requestSchema.safeParse>;
  try {
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let length = 0;
    let body = "";
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      length += chunk.value.byteLength;
      if (length > 12_288) {
        await reader.cancel();
        return response({ error: "حجم الطلب يتجاوز الحد المسموح." }, 413);
      }
      body += decoder.decode(chunk.value, { stream: true });
    }
    parsed = requestSchema.safeParse(JSON.parse(body + decoder.decode()));
  } catch {
    return response({ error: "تعذرت قراءة الطلب." }, 400);
  } finally {
    reader.releaseLock();
  }
  if (!parsed.success)
    return response({ error: "بيانات الطلب غير صالحة." }, 400);
  const input = parsed.data;
  if (input.action === "start")
    return response({ caseId: caseIds[randomInt(caseIds.length)], version: 1 });
  const campaign = cases[input.key.caseId];
  const change = caseChanges[input.key.caseId];
  const first = validatePlan(input.first, campaign.initial);
  if (!first.success)
    return response({ error: "الخطة الأولى لا تستوفي قيود الحالة." }, 422);
  if (input.action === "reveal") return response(change);
  const second = validatePlan(input.second, revisedLimits(campaign, change));
  if (!second.success)
    return response({ error: "الخطة المعدّلة لا تستوفي قيود المستجد." }, 422);
  const context = followUpContext(input.key, change, first.data, second.data);
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL?.trim();
  if (!apiKey || !model || apiKey === "PLACEHOLDER")
    return response(adaptiveFallback(context, "missing_configuration"));
  const client = request.headers.get("x-vercel-forwarded-for") ?? "local";
  if (!allow(client))
    return response(adaptiveFallback(context, "rate_limited"));
  let raw: unknown;
  try {
    raw = await requestStructuredQuestion(
      context,
      { apiKey, model },
      instructions,
    );
  } catch (error) {
    return response(
      adaptiveFallback(
        context,
        error instanceof SyntaxError ? "invalid_output" : "unavailable",
      ),
    );
  }
  try {
    return response({
      ...validateAdaptiveQuestion(raw, context),
      source: "gemini",
      reason: null,
      generatedAt: new Date().toISOString(),
    });
  } catch {
    return response(adaptiveFallback(context, "invalid_output"));
  }
}
