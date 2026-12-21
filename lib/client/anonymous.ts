import { type AppRecord, initialSession } from "@/lib/applications";

const ID_KEY = "cvtailor.anonId";
const APPS_KEY = "cvtailor-anon-apps-v1";
export const ANON_CHANGED = "cvtailor-anon-changed";

/** A random id for this browser, so visitors without an account can use the AI with a daily cap. */
export function anonId(): string {
  let id = localStorage.getItem(ID_KEY);
  if (!id || !/^[A-Za-z0-9-]{20,64}$/.test(id)) {
    id = crypto.randomUUID();
    localStorage.setItem(ID_KEY, id);
  }
  return id;
}

/** Headers for the AI calls: the browser id when the page is running in a browser. */
export function anonHeaders(): Record<string, string> {
  return typeof window === "undefined" ? {} : { "x-anon-id": anonId() };
}

/** The raw saved visitor work, as a string (stable between reads when nothing changed). */
export function anonAppsRaw(): string {
  try {
    return localStorage.getItem(APPS_KEY) ?? "";
  } catch {
    return "";
  }
}

/** Work saved in this browser by a visitor who has not signed in. */
export function loadAnonApps(): AppRecord[] {
  return parseAnonApps(anonAppsRaw());
}

export function parseAnonApps(raw: string): AppRecord[] {
  try {
    const parsed = JSON.parse(raw || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.map((a: AppRecord) => ({ ...a, session: { ...initialSession(), ...a.session } }));
  } catch {
    return [];
  }
}

export function saveAnonApps(apps: AppRecord[]): void {
  try {
    if (apps.length === 0) localStorage.removeItem(APPS_KEY);
    else localStorage.setItem(APPS_KEY, JSON.stringify(apps));
    window.dispatchEvent(new Event(ANON_CHANGED));
  } catch {
    // Storage is full or blocked. The work stays on screen for this visit only.
  }
}

export function clearAnonApps(): void {
  localStorage.removeItem(APPS_KEY);
  window.dispatchEvent(new Event(ANON_CHANGED));
}

