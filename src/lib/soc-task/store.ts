"use client";
import { createLocalAttemptStore } from "../assessment/local-store";
import { socAttemptSchema, socStorageKey } from "./task";
const store = createLocalAttemptStore(socStorageKey, socAttemptSchema);
export const saveSocAttempt = store.saveAttempt;
export const useSocAttempt = store.useAttempt;
