"use client";
import { createLocalAttemptStore } from "../assessment/local-store";
import { fourAttemptSchema, fourStorageKey } from "./task";
const store = createLocalAttemptStore(fourStorageKey, fourAttemptSchema);
export const useFourAttempt = store.useAttempt;
export const saveFourAttempt = store.saveAttempt;
