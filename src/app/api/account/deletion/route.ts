import { z } from "zod";
import {
  accountFailure,
  accountOwner,
  privateJson,
  readAccountBody,
} from "@/lib/firebase/admin";
import {
  DELETION_CONFIRMATION,
  deleteAccount,
  deletionStatus,
} from "@/lib/cloud/deletion";
export const runtime = "nodejs";
export async function GET(request: Request) {
  try {
    return privateJson(await deletionStatus(request));
  } catch (error) {
    return accountFailure(error);
  }
}
export async function DELETE(request: Request) {
  try {
    await accountOwner(request);
    z.object({
      confirmation: z.literal(DELETION_CONFIRMATION),
      consent: z.literal(true),
    })
      .strict()
      .parse(await readAccountBody(request));
    return privateJson(await deleteAccount(request));
  } catch (error) {
    return accountFailure(error);
  }
}
