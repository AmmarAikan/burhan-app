import {
  accountFailure,
  privateJson,
  readAccountBody,
} from "@/lib/firebase/admin";
import {
  uploadChunk,
  verificationAction,
} from "@/lib/certificates/verification/server";
export const runtime = "nodejs";
export const maxDuration = 60;
export async function POST(request: Request) {
  try {
    return privateJson(
      await verificationAction(request, await readAccountBody(request)),
    );
  } catch (error) {
    return accountFailure(error);
  }
}
export async function PUT(request: Request) {
  try {
    return privateJson(await uploadChunk(request));
  } catch (error) {
    return accountFailure(error);
  }
}
