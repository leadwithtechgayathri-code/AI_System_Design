"use client";

import { useSyncExternalStore } from "react";
import { NO_PROGRESS, readProgress, subscribeProgress, type Progress } from "./progress";

export function useProgress(): Progress {
  return useSyncExternalStore(subscribeProgress, readProgress, () => NO_PROGRESS);
}
