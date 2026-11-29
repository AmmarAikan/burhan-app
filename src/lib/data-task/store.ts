"use client";
import { createLocalAttemptStore } from "../assessment/local-store";
import { dataAttemptSchema, dataStorageKey } from "./task";
const store = createLocalAttemptStore(dataStorageKey, dataAttemptSchema);
export const saveDataAttempt = store.saveAttempt;
export const useDataAttempt = store.useAttempt;
