import {
  accountFailure,
  accountOwner,
  privateJson,
  readAccountBody,
} from "@/lib/firebase/admin";
import { issueCertificate, listCertificates } from "@/lib/certificates/server";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    await accountOwner(request);
    return privateJson(
      await issueCertificate(request, await readAccountBody(request)),
    );
  } catch (e) {
    return accountFailure(e);
  }
}
export async function GET(request: Request) {
  try {
    return privateJson(await listCertificates(request));
  } catch (e) {
    return accountFailure(e);
  }
}
