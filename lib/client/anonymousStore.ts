"use client";

import { ANON_CHANGED, anonAppsRaw } from "@/lib/client/anonymous";

/** Calls back when a visitor's saved work changes, in this tab or another. Returns the unsubscribe. */
export function subscribeAnonApps(callback: () => void): () => void {
  window.addEventListener(ANON_CHANGED, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(ANON_CHANGED, callback);
    window.removeEventListener("storage", callback);
  };
}

export const getAnonAppsRaw = anonAppsRaw;
