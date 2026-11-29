import { z } from "zod";
import {
  accountFailure,
  privateJson,
  readAccountBody,
  accountOwner,
} from "@/lib/firebase/admin";
import { getCloud, deleteCloud } from "@/lib/cloud/server";
export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: Request, { params }: Context) {
  try {
    return privateJson({ record: await getCloud(request, (await params).id) });
  } catch (e) {
    return accountFailure(e);
  }
}
export async function DELETE(request: Request, { params }: Context) {
  try {
    await accountOwner(request);
    const b = z
      .object({ revision: z.number().int().positive() })
      .strict()
      .parse(await readAccountBody(request));
    await deleteCloud(request, (await params).id, b.revision);
    return privateJson({ deleted: true });
  } catch (e) {
    return accountFailure(e);
  }
}
