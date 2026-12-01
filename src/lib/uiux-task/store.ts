"use client";
import { createLocalAttemptStore } from "../assessment/local-store";
import { uiuxAttemptSchema, uiuxStorageKey } from "./task";
const store = createLocalAttemptStore(uiuxStorageKey, uiuxAttemptSchema);
export const useUiuxAttempt = store.useAttempt;
export const saveUiuxAttempt = store.saveAttempt;
