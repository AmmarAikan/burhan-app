"use client";
import { createLocalAttemptStore } from "../assessment/local-store";
import { webAttemptSchema, webStorageKey } from "./task";
const store = createLocalAttemptStore(webStorageKey, webAttemptSchema);
export const saveWebAttempt = store.saveAttempt;
export const useWebAttempt = store.useAttempt;
