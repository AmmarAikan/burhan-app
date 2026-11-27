"use client";
import { useSyncExternalStore } from "react";
import {
  createSession,
  sessionSchema,
  STORAGE_KEY,
  type Session,
} from "./session";

type Snapshot = {
  session: Session;
  storageAvailable: boolean;
  recoveryWarning: boolean;
};
const serverSnapshot: Snapshot = {
  session: createSession(),
  storageAvailable: true,
  recoveryWarning: false,
};
let snapshot = serverSnapshot;
let initialized = false;
const listeners = new Set<() => void>();

function getSnapshot(): Snapshot {
  if (!initialized) {
    initialized = true;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = sessionSchema.safeParse(JSON.parse(saved));
        snapshot = parsed.success
          ? {
              session: parsed.data,
              storageAvailable: true,
              recoveryWarning: false,
            }
          : { ...serverSnapshot, recoveryWarning: true };
      } else snapshot = serverSnapshot;
    } catch {
      snapshot = { ...serverSnapshot, storageAvailable: false };
    }
  }
  return snapshot;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      initialized = false;
      listeners.forEach((notify) => notify());
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function updateSession(update: (current: Session) => Session) {
  const current = getSnapshot();
  const session = sessionSchema.parse(update(current.session));
  snapshot = { ...current, session, recoveryWarning: false };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    snapshot = { ...snapshot, storageAvailable: false };
  }
  listeners.forEach((notify) => notify());
}

export function useSession() {
  return useSyncExternalStore(subscribe, getSnapshot, () => serverSnapshot);
}
