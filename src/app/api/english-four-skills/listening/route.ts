import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { readAccountBody } from "@/lib/firebase/admin";
import {
  submitListening,
  validateFourServer,
} from "@/lib/english-four/listening-server";
export const runtime = "nodejs";
const requestSchema = z
  .object({ intent: z.enum(["audio", "submit"]), attempt: z.unknown() })
  .strict();
export async function POST(request: Request) {
  try {
    const input = requestSchema.parse(await readAccountBody(request));
    const a = validateFourServer(input.attempt);
    if (a.phase !== "listening")
      return Response.json(
        { error: "أكمل القراءة وثبّت البريد الأول قبل الاستماع." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    if (input.intent === "submit")
      return Response.json(
        { attempt: submitListening(a, new Date().toISOString()) },
        { headers: { "Cache-Control": "no-store" } },
      );
    const audio = await readFile(
      path.join(process.cwd(), "assets/english-four/listening-v2.mp3"),
    );
    return new Response(audio, {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return Response.json(
      {
        error:
          "تعذر قبول الطلب أو تحميل الاستماع. راجع المرحلة والإجابات ثم أعد المحاولة؛ بياناتك السابقة محفوظة.",
      },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
}
