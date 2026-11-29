"use client";
import { createLocalAttemptStore } from "../assessment/local-store";
import { englishAttemptSchema, englishStorageKey } from "./task";
const store = createLocalAttemptStore(englishStorageKey, englishAttemptSchema);
export const saveEnglishAttempt = store.saveAttempt;
export const useEnglishAttempt = store.useAttempt;
