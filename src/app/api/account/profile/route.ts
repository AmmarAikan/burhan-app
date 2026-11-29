import {
  accountFailure,
  privateJson,
  readAccountBody,
} from "@/lib/firebase/admin";
import { userProfile } from "@/lib/cloud/server";
import { z } from "zod";
import { profilePreference } from "@/lib/cloud/codec";
export const runtime = "nodejs";
export async function GET(request: Request) {
  try {
    return privateJson(await userProfile(request));
  } catch (e) {
    return accountFailure(e);
  }
}
export async function PATCH(request: Request) {
  try {
    const b = z
      .object({ preference: profilePreference })
      .strict()
      .parse(await readAccountBody(request));
    return privateJson(await userProfile(request, b.preference));
  } catch (e) {
    return accountFailure(e);
  }
}
