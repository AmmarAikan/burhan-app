import {
  accountFailure,
  privateJson,
  readAccountBody,
  accountOwner,
} from "@/lib/firebase/admin";
import { listCloud, saveCloud } from "@/lib/cloud/server";
export const runtime = "nodejs";
export async function GET(request: Request) {
  try {
    return privateJson(await listCloud(request));
  } catch (e) {
    return accountFailure(e);
  }
}
export async function POST(request: Request) {
  try {
    await accountOwner(request);
    return privateJson(
      await saveCloud(request, await readAccountBody(request)),
    );
  } catch (e) {
    return accountFailure(e);
  }
}
