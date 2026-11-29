"use client";
import { useSyncExternalStore } from "react";
import type { z } from "zod";
import type { AssessmentAttempt } from "./attempt";

export function createLocalAttemptStore(
  key: string,
  schema: z.ZodType<AssessmentAttempt>,
) {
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
      raw = localStorage.getItem(key);
    } catch {
      return (state = { ...empty, storage: "unavailable" });
    }
    try {
      if (!raw) return (state = empty);
      if (raw.length > 200_000)
        return (state = { ...empty, storage: "invalid" });
      const parsed = schema.safeParse(JSON.parse(raw));
      return (state = parsed.success
        ? { attempt: parsed.data, storage: "available" }
        : { ...empty, storage: "invalid" });
    } catch {
      return (state = { ...empty, storage: "invalid" });
    }
  }
  function subscribe(notify: () => void) {
    listeners.add(notify);
    const onStorage = (event: StorageEvent) => {
      if (event.key === key || event.key === null) {
        initialized = false;
        notify();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(notify);
      window.removeEventListener("storage", onStorage);
    };
  }
  function saveAttempt(
    update: (current: AssessmentAttempt | null) => AssessmentAttempt,
  ) {
    const attempt = schema.parse(update(read().attempt));
    let storage: State["storage"] = "available";
    try {
      localStorage.setItem(key, JSON.stringify(attempt));
    } catch {
      storage = "unavailable";
    }
    state = { attempt, storage };
    listeners.forEach((notify) => notify());
  }
  function useAttempt() {
    return useSyncExternalStore(subscribe, read, () => empty);
  }
  return { saveAttempt, useAttempt };
}
