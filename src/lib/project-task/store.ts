"use client";
import { createLocalAttemptStore } from "../assessment/local-store";
import { projectStorageKey, projectAttemptSchema } from "./task";
const store = createLocalAttemptStore(projectStorageKey, projectAttemptSchema);
export const useProjectAttempt = store.useAttempt;
export const saveProjectAttempt = store.saveAttempt;
