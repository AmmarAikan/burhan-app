"use client";
import { useSyncExternalStore } from "react";
import { adaptiveStorageKey, attemptSchema, type Attempt } from "./attempt";

type Snapshot = {
  attempt: Attempt | null;
  storage: "available" | "unavailable" | "invalid";
};
const initial: Snapshot = { attempt: null, storage: "available" };
let snapshot = initial;
let initialized = false;
const listeners = new Set<() => void>();

function read(): Snapshot {
  if (initialized) return snapshot;
  initialized = true;
  let saved: string | null;
  try {
    saved = localStorage.getItem(adaptiveStorageKey);
  } catch {
    return (snapshot = { ...initial, storage: "unavailable" });
  }
  if (!saved) return (snapshot = initial);
  try {
    return (snapshot = {
      attempt: attemptSchema.parse(JSON.parse(saved)),
      storage: "available",
    });
  } catch {
    return (snapshot = { ...initial, storage: "invalid" });
  }
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== adaptiveStorageKey && event.key !== null) return;
    initialized = false;
    notify();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", onStorage);
  };
}

export function saveAttempt(
  update: (attempt: Attempt | null) => Attempt | null,
) {
  const current = read();
  const attempt = update(current.attempt);
  if (attempt === current.attempt) return;
  let storage: Snapshot["storage"] = "available";
  try {
    if (attempt)
      localStorage.setItem(adaptiveStorageKey, JSON.stringify(attempt));
    else localStorage.removeItem(adaptiveStorageKey);
  } catch {
    storage = "unavailable";
  }
  snapshot = { attempt, storage };
  listeners.forEach((notify) => notify());
}

export function useAttempt() {
  return useSyncExternalStore(subscribe, read, () => initial);
}
