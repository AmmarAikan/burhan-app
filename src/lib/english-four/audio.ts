import { recordingSchema, type RecordingMetadata } from "./task";
export const MAX_RECORDING_BYTES = 10 * 1024 * 1024;
export const audioFormats = {
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  wav: "audio/wav",
  webm: "audio/webm",
} as const;
export function sniffAudio(
  bytes: Uint8Array,
): keyof typeof audioFormats | null {
  const text = (a: number, b: number) =>
    String.fromCharCode(...bytes.slice(a, b));
  if (text(0, 4) === "RIFF" && text(8, 12) === "WAVE") return "wav";
  if (
    text(0, 3) === "ID3" ||
    (bytes[0] === 255 && (bytes[1] & 224) === 224 && (bytes[1] & 6) !== 0)
  )
    return "mp3";
  if (text(4, 8) === "ftyp") return "m4a";
  if (
    bytes[0] === 0x1a &&
    bytes[1] === 0x45 &&
    bytes[2] === 0xdf &&
    bytes[3] === 0xa3
  )
    return "webm";
  return null;
}
export function checkAudioSize(size: number) {
  if (!size || size > MAX_RECORDING_BYTES)
    throw new Error("اختر تسجيلًا غير فارغ بحجم لا يتجاوز 10MB.");
}
export function checkAudioDuration(duration: number) {
  if (!Number.isFinite(duration) || duration < 30 || duration > 60)
    throw new Error("يجب أن تكون مدة التسجيل بين 30 و60 ثانية.");
}
export async function digestAudio(blob: Blob) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()),
    ),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
}
export async function inspectRecording(
  file: File,
): Promise<{ blob: Blob; metadata: RecordingMetadata }> {
  checkAudioSize(file.size);
  const format = sniffAudio(
    new Uint8Array(await file.slice(0, 32).arrayBuffer()),
  );
  if (!format)
    throw new Error(
      "محتوى الملف غير مدعوم؛ استخدم MP3 أو M4A أو WAV أو WebM صوتيًا.",
    );
  const aliases = {
    mp3: ["audio/mpeg", "audio/mp3"],
    m4a: ["audio/mp4", "audio/x-m4a", "video/mp4"],
    wav: ["audio/wav", "audio/wave", "audio/x-wav"],
    webm: ["audio/webm", "video/webm"],
  };
  if (
    file.type &&
    file.type !== "application/octet-stream" &&
    !aliases[format].includes(file.type.toLowerCase())
  )
    throw new Error("نوع الملف المعلن لا يطابق محتواه الصوتي.");
  const mime = audioFormats[format],
    player = document.createElement("audio");
  if (!player.canPlayType(mime))
    throw new Error("هذا المتصفح لا يدعم تشغيل هذه الصيغة؛ جرّب MP3 أو WAV.");
  const { parseBlob } = await import("music-metadata");
  const blob = new Blob([file], { type: mime });
  let duration: number;
  try {
    const parsed = await parseBlob(blob, { duration: true, skipCovers: true });
    if (parsed.format.trackInfo.some((t) => t.video || t.type === 1))
      throw new Error("video");
    if (parsed.format.duration !== undefined)
      checkAudioDuration(parsed.format.duration);
    const context = new AudioContext();
    try {
      const decoded = await context.decodeAudioData(await blob.arrayBuffer());
      duration = decoded.duration;
      checkAudioDuration(duration);
    } finally {
      await context.close();
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes("30 و60")) throw error;
    throw new Error(
      "تعذر التحقق من صوت صالح في الملف. أعد تصديره كملف صوتي MP3 أو WAV؛ لا تُقبل ملفات الفيديو.",
    );
  }
  return {
    blob,
    metadata: recordingSchema.parse({
      id: crypto.randomUUID(),
      duration,
      bytes: blob.size,
      format,
      mime,
      sha256: await digestAudio(blob),
      savedAt: new Date().toISOString(),
      storage: "local-only",
      humanReview: "pending",
    }),
  };
}

const database = "burhan-private-speaking-v1",
  store = "recordings";
const scope = (owner: string | null) => (owner ? "user:" + owner : "guest");
function key(owner: string | null, attemptId: string, recordingId: string) {
  return scope(owner) + ":" + attemptId + ":" + recordingId;
}
function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("التخزين الصوتي غير مدعوم في هذا المتصفح."));
      return;
    }
    const request = indexedDB.open(database, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(store);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(new Error("التخزين الصوتي مرفوض أو غير متاح."));
    request.onblocked = () =>
      reject(new Error("أغلق تبويبات بُرهان القديمة ثم أعد حفظ التسجيل."));
  });
}
export async function putRecording(
  owner: string | null,
  attemptId: string,
  metadata: RecordingMetadata,
  blob: Blob,
) {
  recordingSchema.parse(metadata);
  if (
    blob.size !== metadata.bytes ||
    (await digestAudio(blob)) !== metadata.sha256
  )
    throw new Error("بيانات التسجيل لا تطابق الملف.");
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(store, "readwrite");
      tx.objectStore(store).put(
        { owner: scope(owner), attemptId, metadata, blob },
        key(owner, attemptId, metadata.id),
      );
      tx.oncomplete = () => resolve();
      tx.onabort = tx.onerror = () =>
        reject(
          new Error(
            "لم يُحفظ الصوت؛ قد تكون المساحة ممتلئة أو التخزين مرفوضًا. النسخة السابقة والمراحل النصية باقية.",
          ),
        );
    });
  } catch {
    throw new Error(
      "لم يُحفظ الصوت؛ قد تكون المساحة ممتلئة أو التخزين مرفوضًا. النسخة السابقة والمراحل النصية باقية.",
    );
  } finally {
    db.close();
  }
}
export async function getRecording(
  owner: string | null,
  attemptId: string,
  metadata: RecordingMetadata,
): Promise<Blob | null> {
  const db = await openDatabase();
  try {
    const entry = await new Promise<
      | {
          owner: string;
          attemptId: string;
          metadata: RecordingMetadata;
          blob: Blob;
        }
      | undefined
    >((resolve, reject) => {
      const request = db
        .transaction(store)
        .objectStore(store)
        .get(key(owner, attemptId, metadata.id));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error("تعذر فتح التسجيل المحلي."));
    });
    if (
      !entry ||
      entry.owner !== scope(owner) ||
      entry.attemptId !== attemptId ||
      JSON.stringify(entry.metadata) !== JSON.stringify(metadata)
    )
      return null;
    if (
      !(entry.blob instanceof Blob) ||
      entry.blob.size !== metadata.bytes ||
      (await digestAudio(entry.blob)) !== metadata.sha256
    )
      return null;
    return entry.blob;
  } finally {
    db.close();
  }
}
export async function deleteRecording(
  owner: string | null,
  attemptId: string,
  metadata: RecordingMetadata,
) {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(store, "readwrite");
      tx.objectStore(store).delete(key(owner, attemptId, metadata.id));
      tx.oncomplete = () => resolve();
      tx.onerror = tx.onabort = () =>
        reject(new Error("تعذر حذف الملف المحلي؛ لم تتغير المحاولة."));
    });
  } finally {
    db.close();
  }
}
