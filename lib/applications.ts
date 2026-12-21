import { type CandidateProfile, emptyProfile, type JDProfile, type ScoreReport, type TailoredCV } from "@/lib/schemas";
import type { ChatMessage } from "@/components/ChatPanel";

/** Working state of one job application (what the 3-step flow edits). */
export type Session = {
  step: 1 | 2 | 3;
  profile: CandidateProfile;
  jdRaw: string;
  jd: JDProfile | null;
  history: TailoredCV[];
  historyIndex: number;
  chat: ChatMessage[];
  warnings: string[];
  /** Score of the original CV (profile) against the JD, before tailoring. */
  scoreBefore?: ScoreReport | null;
  /** Score of the tailored CV against the JD. */
  scoreAfter?: ScoreReport | null;
  /** Id/name of the CV currently being worked on (a record can hold several CVs for the same job). */
  cvId?: string;
  cvName?: string;
  /** The record's other CVs; the active one lives in history/chat/warnings/scoreAfter above. */
  otherCvs?: CvSlot[];
  /** Which profile tab to open first (set when the record is created from the overview). */
  profileMode?: "upload" | "manual";
};

/** A parked CV (its version history, chat and score). */
export type CvSlot = {
  id: string;
  name: string;
  history: TailoredCV[];
  historyIndex: number;
  chat: ChatMessage[];
  warnings: string[];
  scoreAfter?: ScoreReport | null;
};

const MAIN_CV = "main";

function activeSlot(s: Session): CvSlot {
  return {
    id: s.cvId ?? MAIN_CV,
    name: s.cvName || "CV 1",
    history: s.history,
    historyIndex: s.historyIndex,
    chat: s.chat,
    warnings: s.warnings,
    scoreAfter: s.scoreAfter,
  };
}

const fromSlot = (c: CvSlot): Partial<Session> => ({
  cvId: c.id,
  cvName: c.name,
  history: c.history,
  historyIndex: c.historyIndex,
  chat: c.chat,
  warnings: c.warnings,
  scoreAfter: c.scoreAfter ?? null,
});

/** All CVs of a record (active first), for pickers and counts. */
export function listCvs(s: Session): { id: string; name: string; active: boolean }[] {
  const a = activeSlot(s);
  return [{ id: a.id, name: a.name, active: true }, ...(s.otherCvs ?? []).map((c) => ({ id: c.id, name: c.name, active: false }))];
}

export function switchCv(s: Session, id: string): Session {
  const target = (s.otherCvs ?? []).find((c) => c.id === id);
  if (!target) return s;
  const others = (s.otherCvs ?? []).filter((c) => c.id !== id);
  const next = { ...s, ...fromSlot(target), otherCvs: [...others, activeSlot(s)] };
  return { ...next, step: target.history.length ? 3 : 2 };
}

/** Adds a CV and makes it active: a copy of the current one, or an empty one to generate. */
export function addCv(s: Session, name: string, copy: boolean): Session {
  const parked = [...(s.otherCvs ?? []), activeSlot(s)];
  const cur = s.history[s.historyIndex];
  const slot: CvSlot =
    copy && cur
      ? { id: crypto.randomUUID(), name, history: [cur], historyIndex: 0, chat: [], warnings: [], scoreAfter: null }
      : { id: crypto.randomUUID(), name, history: [], historyIndex: -1, chat: [], warnings: [], scoreAfter: null };
  return { ...s, ...fromSlot(slot), otherCvs: parked, step: slot.history.length ? 3 : 2 };
}

export function renameCv(s: Session, name: string): Session {
  return { ...s, cvName: name };
}

export function deleteActiveCv(s: Session): Session {
  const others = s.otherCvs ?? [];
  if (others.length === 0) return s;
  const [next, ...rest] = others;
  return { ...s, ...fromSlot(next), otherCvs: rest, step: next.history.length ? 3 : 2 };
}

/** One entry in the overview list: a tailored CV plus the job application it is for. */
export type AppRecord = {
  id: string;
  label: string;
  /** Company the role is with. Optional for records saved before this field existed. */
  company?: string;
  url: string;
  createdAt: number;
  updatedAt: number;
  session: Session;
};

export type Store = {
  apps: AppRecord[];
  activeId: string | null;
  view: "overview" | "work" | "profile";
};

export const initialSession = (): Session => ({
  step: 1,
  profile: emptyProfile(),
  jdRaw: "",
  jd: null,
  history: [],
  historyIndex: -1,
  chat: [],
  warnings: [],
});

export function newRecord(session: Session = initialSession()): AppRecord {
  const now = Date.now();
  return { id: crypto.randomUUID(), label: "", url: "", createdAt: now, updatedAt: now, session };
}

/** The version shown for one CV of a record (the active CV or a parked one). */
export function cvVersion(s: Session, cvId: string): TailoredCV | null {
  if (cvId === activeSlot(s).id) return s.history[s.historyIndex] ?? null;
  const slot = (s.otherCvs ?? []).find((c) => c.id === cvId);
  return slot ? (slot.history[slot.historyIndex] ?? null) : null;
}

/** Adds a parked copy of one CV of the record. The active CV does not change. */
export function duplicateCvById(s: Session, cvId: string, name: string): Session {
  const current = cvVersion(s, cvId);
  const slot: CvSlot = {
    id: crypto.randomUUID(),
    name,
    history: current ? [current] : [],
    historyIndex: current ? 0 : -1,
    chat: [],
    warnings: [],
    scoreAfter: null,
  };
  return { ...s, otherCvs: [...(s.otherCvs ?? []), slot] };
}

export function renameCvById(s: Session, cvId: string, name: string): Session {
  if (cvId === activeSlot(s).id) return { ...s, cvName: name };
  return { ...s, otherCvs: (s.otherCvs ?? []).map((c) => (c.id === cvId ? { ...c, name } : c)) };
}

/** Removes one CV from the record. Deleting the record's last CV is the caller's job (delete the record). */
export function removeCvById(s: Session, cvId: string): Session {
  if (cvId === activeSlot(s).id) return deleteActiveCv(s);
  return { ...s, otherCvs: (s.otherCvs ?? []).filter((c) => c.id !== cvId) };
}

export function currentCv(app: AppRecord): TailoredCV | null {
  return app.session.history[app.session.historyIndex] ?? null;
}

/** Name shown for a record: the user's label, else something derived from the JD/CV. */
export function displayLabel(app: AppRecord): string {
  if (app.label.trim()) return app.label.trim();
  const jd = app.session.jd;
  if (jd?.jobTitle) return jd.jobTitle;
  return "Untitled application";
}

/** Only http(s) URLs are rendered as links (blocks javascript: and similar). */
export function safeUrl(url: string): string | null {
  const t = url.trim();
  if (!t) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

export const STORE_KEY = "cv-tailor-apps-v1";
const LEGACY_KEY = "cv-tailor-session-v1";

/** Loads the store from localStorage, migrating the old single-session format if present. */
export function loadStore(): Store {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Store;
      if (Array.isArray(parsed.apps) && parsed.apps.length > 0) {
        const apps = parsed.apps.map((a) => ({ ...a, session: { ...initialSession(), ...a.session } }));
        const activeId = apps.some((a) => a.id === parsed.activeId) ? parsed.activeId : apps[0].id;
        return { apps, activeId, view: parsed.view === "work" ? "work" : "overview" };
      }
    }
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const rec = newRecord({ ...initialSession(), ...JSON.parse(legacy) });
      localStorage.removeItem(LEGACY_KEY);
      return { apps: [rec], activeId: rec.id, view: "overview" };
    }
  } catch {
    localStorage.removeItem(STORE_KEY);
  }
  const rec = newRecord();
  return { apps: [rec], activeId: rec.id, view: "work" };
}
