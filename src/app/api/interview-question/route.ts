import "server-only";
import { createHash } from "node:crypto";
import { fallbackQuestion } from "@/lib/interview";
import { interviewInputSchema } from "@/lib/validation";
import { createLimiter } from "@/lib/rate-limit";
import { getInterviewQuestion } from "@/lib/server/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 20;
const MAX_BODY_BYTES = 12_288;
const allow = createLimiter();

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  try {
    if (
      origin &&
      new URL(origin).host !==
        (request.headers.get("host") ?? new URL(request.url).host)
    )
      return json({ error: "هذا الطلب غير مسموح." }, 403);
  } catch {
    return json({ error: "هذا الطلب غير مسموح." }, 403);
  }
  if (!request.headers.get("content-type")?.includes("application/json"))
    return json({ error: "صيغة الطلب غير صحيحة." }, 415);
  const reader = request.body?.getReader();
  if (!reader) return json({ error: "أرسل القرارين أولًا." }, 400);
  let bytes = 0;
  const chunks: Uint8Array[] = [];
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > MAX_BODY_BYTES) {
        await reader.cancel();
        return json({ error: "حجم الطلب يتجاوز الحد المسموح." }, 413);
      }
      chunks.push(chunk.value);
    }
    const body = new Uint8Array(bytes);
    let offset = 0;
    for (const chunk of chunks) {
      body.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const parsed = interviewInputSchema.safeParse(
      JSON.parse(new TextDecoder().decode(body)),
    );
    if (!parsed.success)
      return json(
        { error: "راجع ميزانيات القرارين وحدود القنوات وطول التبرير." },
        400,
      );
    const address =
      request.headers.get("x-vercel-forwarded-for") ??
      request.headers.get("x-forwarded-for") ??
      "local";
    const client = createHash("sha256").update(address).digest("hex");
    if (!allow(client))
      return json(fallbackQuestion(parsed.data, "rate_limited"));
    return json(await getInterviewQuestion(parsed.data));
  } catch {
    return json({ error: "تعذر قراءة المدخلات. أرسل طلبًا صالحًا." }, 400);
  } finally {
    reader.releaseLock();
  }
}
