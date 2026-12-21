/**
 * A row action the visitor chose before signing in. It is kept for the one Google sign-in round trip
 * (same tab, so sessionStorage survives the redirect) and applied once the signed-in app loads.
 */
export type PendingAction = { action: "upload" | "create" | "matched" | "apply"; url: string; jd?: string };

const KEY = "cvtailor.pendingAction";
const ACTIONS: PendingAction["action"][] = ["upload", "create", "matched", "apply"];

export function savePendingAction(p: PendingAction): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ action: p.action, url: p.url.slice(0, 2000), jd: (p.jd ?? "").slice(0, 30000) }));
  } catch {
    // Storage can be blocked. The visitor then lands on the list without the pending row.
  }
}

/** Reads and clears the pending action. Returns null when there is none or it is malformed. */
export function takePendingAction(): PendingAction | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<PendingAction>;
    if (!v || !ACTIONS.includes(v.action as PendingAction["action"]) || typeof v.url !== "string") return null;
    return { action: v.action as PendingAction["action"], url: v.url, jd: typeof v.jd === "string" ? v.jd : "" };
  } catch {
    return null;
  }
}
