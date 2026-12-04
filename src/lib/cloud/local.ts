import { adapters, kinds, parsePayload, type AttemptKind } from "./codec";
export type LocalCandidate = {
  kind: AttemptKind;
  id: string;
  payload: unknown;
  bytes: number;
  route?: string;
};
export async function localCandidate(
  kind: AttemptKind,
  storage: Pick<Storage, "getItem"> = localStorage,
): Promise<LocalCandidate | null> {
  const raw = storage.getItem(adapters[kind].key);
  if (!raw) return null;
  if (raw.length > 180_000)
    throw new Error("البيانات المحلية كبيرة أو غير مدعومة.");
  const payload = parsePayload(kind, JSON.parse(raw));
  const serialized = JSON.stringify(payload);
  const id =
    kind === "marketing-classic"
      ? "classic-" +
        Array.from(
          new Uint8Array(
            await crypto.subtle.digest(
              "SHA-256",
              new TextEncoder().encode(serialized),
            ),
          ),
          (n) => n.toString(16).padStart(2, "0"),
        ).join("")
      : (payload as { id: string }).id;
  return {
    kind,
    route: adapters[kind].route,
    id,
    payload,
    bytes: new TextEncoder().encode(serialized).length,
  };
}
export async function scanLocal() {
  const candidates: LocalCandidate[] = [],
    invalid: AttemptKind[] = [];
  for (const kind of kinds)
    try {
      const c = await localCandidate(kind);
      if (c) candidates.push(c);
    } catch {
      invalid.push(kind);
    }
  return { candidates, invalid };
}
export function restoreLocal(kind: AttemptKind, payload: unknown) {
  const parsed = parsePayload(kind, payload),
    key = adapters[kind].key;
  // Call only after explicit confirmation; preserve the previous device version before replacement.
  const previous = localStorage.getItem(key);
  if (previous !== null)
    localStorage.setItem(
      "burhan:restore-backup:" + kind + ":" + crypto.randomUUID(),
      previous,
    );
  localStorage.setItem(key, JSON.stringify(parsed));
  window.dispatchEvent(new StorageEvent("storage", { key }));
}
