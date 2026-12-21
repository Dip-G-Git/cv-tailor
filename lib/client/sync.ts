import { type AppRecord, loadStore, STORE_KEY, type Store } from "@/lib/applications";

const UI_KEY = "cv-tailor-ui-v1";
const LEGACY_KEY = "cv-tailor-session-v1";

type Ui = Pick<Store, "activeId" | "view">;

export function loadUi(): Partial<Ui> {
  try {
    return JSON.parse(localStorage.getItem(UI_KEY) || "{}");
  } catch {
    return {};
  }
}
export const saveUi = (ui: Ui) => localStorage.setItem(UI_KEY, JSON.stringify(ui));

export async function fetchApps(): Promise<AppRecord[]> {
  const res = await fetch("/api/applications");
  if (!res.ok) throw new Error(res.status === 401 ? "Please sign in again." : "Could not load your applications.");
  return ((await res.json()) as { apps: AppRecord[] }).apps;
}

export async function putApp(app: AppRecord): Promise<void> {
  const { id, label, url, company, createdAt, updatedAt, session } = app;
  const res = await fetch(`/api/applications/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ label, url, company: company ?? "", createdAt, updatedAt, session }),
  });
  if (!res.ok) throw new Error(`Save failed (${res.status}).`);
}

export async function deleteApp(id: string): Promise<void> {
  const res = await fetch(`/api/applications/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error(`Delete failed (${res.status}).`);
}

/** Applications saved in this browser before the database existed (to be uploaded once). */
export function localApps(): AppRecord[] {
  if (!localStorage.getItem(STORE_KEY) && !localStorage.getItem(LEGACY_KEY)) return [];
  return loadStore().apps;
}

/** Removes the old browser copy once it is safely in the database. */
export function clearLocalApps(): void {
  localStorage.removeItem(STORE_KEY);
  localStorage.removeItem(LEGACY_KEY);
}
