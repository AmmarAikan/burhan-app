"use client";
import { useSyncExternalStore } from "react";
import { type AssessmentAttempt } from "../assessment/attempt";
import { webAttemptSchema, webStorageKey } from "./task";

type State = {
  attempt: AssessmentAttempt | null;
  storage: "available" | "unavailable" | "invalid";
};
const empty: State = { attempt: null, storage: "available" };
let state = empty,
  initialized = false;
const listeners = new Set<() => void>();
function read() {
  if (initialized) return state;
  initialized = true;
  let raw: string | null;
  try {
    raw = localStorage.getItem(webStorageKey);
  } catch {
    return (state = { ...empty, storage: "unavailable" });
  }
  try {
    if (!raw) return (state = empty);
    if (raw.length > 200_000) return (state = { ...empty, storage: "invalid" });
    const parsed = webAttemptSchema.safeParse(JSON.parse(raw));
    return (state = parsed.success
      ? { attempt: parsed.data, storage: "available" }
      : { ...empty, storage: "invalid" });
  } catch {
    return (state = { ...empty, storage: "invalid" });
  }
}
function subscribe(notify: () => void) {
  listeners.add(notify);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== webStorageKey && e.key !== null) return;
    initialized = false;
    notify();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", onStorage);
  };
}
export function saveWebAttempt(
  update: (current: AssessmentAttempt | null) => AssessmentAttempt,
) {
  const attempt = webAttemptSchema.parse(update(read().attempt));
  let storage: State["storage"] = "available";
  try {
    localStorage.setItem(webStorageKey, JSON.stringify(attempt));
  } catch {
    storage = "unavailable";
  }
  state = { attempt, storage };
  listeners.forEach((notify) => notify());
}
export function useWebAttempt() {
  return useSyncExternalStore(subscribe, read, () => empty);
}
