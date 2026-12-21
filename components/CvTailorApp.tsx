"use client";

import { useEffect, useRef, useState } from "react";
import {
  type AppRecord,
  addCv,
  deleteActiveCv,
  displayLabel,
  duplicateCvById,
  listCvs,
  removeCvById,
  renameCv,
  renameCvById,
  switchCv,
  initialSession,
  newRecord,
  safeUrl,
  type Session,
  type Store,
} from "@/lib/applications";
import { APP_NAME } from "@/lib/brand";
import { takePendingAction } from "@/lib/pendingAction";
import { describeLayoutChange, resolveLayout, TAILORED_MAX_PAGES, tighteningSteps, withLayout } from "@/lib/layout";
import { postJson } from "@/lib/client/api";
import { clearLocalApps, deleteApp as deleteAppRemote, fetchApps, loadUi, localApps, putApp, saveUi } from "@/lib/client/sync";
import { clearAnonApps, loadAnonApps, saveAnonApps } from "@/lib/client/anonymous";
import { applyProfileFacts, syncProfileFromCv } from "@/lib/rules";
import { cvToPlainText, downloadBlob, fileBaseName } from "@/lib/export/format";
import { jdMatchScore } from "@/lib/jdMatch";
import { buildRuleScore } from "@/lib/ruleScore";
import type { CandidateProfile, ScoreReport, TailoredCV } from "@/lib/schemas";
import { ScoreBadge, ScoreView } from "./ScoreView";
import { ChatPanel, type ChatMessage } from "./ChatPanel";
import { Overview } from "./Overview";
import { AccountMenu, type AccountUser, clearLocalProfileDetails, defaultProfileDetails, FullScreenLoader, ProfilePage, type ProfileDetails, readLocalProfileDetails } from "./Account";
import { fetchProfileDetails, saveProfileDetails } from "@/lib/client/profile";
import { CvEditor } from "./CvEditor";
import { JdStep, TagList } from "./JdStep";
import { LayoutPanel } from "./LayoutPanel";
import { cleanProfile } from "./ProfileForm";
import { ProfileStep } from "./ProfileStep";
import { Button, Card, ErrorBox, Field, Input } from "./ui";

const MAX_HISTORY = 30;
const WIDTH_KEY = "cv-tailor-width-v1";

const STEPS = ["Your profile", "Job description", "Tailored CV"] as const;

const VISITOR: AccountUser = { name: null, email: null, image: null };

/**
 * The CV workspace. Signed in, work lives in the account. A visitor (`anonymous`) works in this browser:
 * nothing is saved to the account, and Download asks them to log in. Their work moves into the account at login.
 */
export function CvTailorApp({
  user: signedIn,
  signOutAction,
  signInAction,
  anonymous = false,
}: {
  user: AccountUser | null;
  signOutAction?: () => Promise<void>;
  signInAction?: () => Promise<void>;
  anonymous?: boolean;
}) {
  const user: AccountUser = signedIn ?? VISITOR;
  const signInFormRef = useRef<HTMLFormElement>(null);
  /** Visitors who press Download are sent to Google sign-in. Their work is already kept in this browser. */
  const requireLogin = () => signInFormRef.current?.requestSubmit();
  const [store, setStore] = useState<Store>({ apps: [], activeId: null, view: "work" });
  const [loaded, setLoaded] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [refining, setRefining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyText, setBusyText] = useState<string | null>(null);
  const [showLayout, setShowLayout] = useState(false);
  const [scoring, setScoring] = useState(false);
  const [details, setDetails] = useState<ProfileDetails>(() => defaultProfileDetails(user));
  // Profile details live on the account. A copy from the old browser-only version is moved over once.
  useEffect(() => {
    if (anonymous) return;
    let cancelled = false;
    (async () => {
      try {
        let saved = await fetchProfileDetails();
        const local = readLocalProfileDetails();
        if (!saved && local) {
          await saveProfileDetails(local);
          clearLocalProfileDetails();
          saved = local;
        }
        if (!cancelled && saved) setDetails(saved);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load your profile.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [anonymous]);
  /** Real page count of the current CV's PDF export (null while measuring). */
  const [pageCount, setPageCount] = useState<number | null>(null);

  const [saveError, setSaveError] = useState<string | null>(null);
  /** Full-width pages by default; the profile page can switch to a centred column. Kept in this browser. */
  const [fullWidth, setFullWidth] = useState(true);
  useEffect(() => {
    setFullWidth(localStorage.getItem(WIDTH_KEY) !== "centred");
  }, []);
  const changeWidth = (next: boolean) => {
    setFullWidth(next);
    localStorage.setItem(WIDTH_KEY, next ? "full" : "centred");
  };
  const page = (max: string) => (fullWidth ? "w-full" : `mx-auto ${max}`);
  /** JSON of each application as last confirmed saved in the database (id -> json). */
  const synced = useRef(new Map<string, string>());

  // Load from the database; applications saved in this browser before it existed are uploaded once.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let apps = anonymous ? loadAnonApps() : await fetchApps();
        const known = new Set(apps.map((a) => a.id));
        apps.forEach((a) => synced.current.set(a.id, JSON.stringify(a)));
        // Work a visitor did before logging in moves into the account, once.
        const visitor = anonymous ? [] : loadAnonApps();
        if (visitor.length) {
          for (const a of visitor) await putApp(a);
          visitor.forEach((a) => synced.current.set(a.id, JSON.stringify(a)));
          clearAnonApps();
          apps = [...apps, ...visitor];
        }
        const local = apps.length === 0 ? localApps() : [];
        if (local.length) {
          for (const a of local) await putApp(a);
          local.forEach((a) => synced.current.set(a.id, JSON.stringify(a)));
          clearLocalApps();
          apps = local;
        } else if (apps.length === 0) {
          apps = [newRecord()];
        }
        if (cancelled) return;
        const ui = loadUi();
        let activeId = apps.some((a) => a.id === ui.activeId) ? (ui.activeId as string) : apps[0].id;
        let view: "work" | "overview" = known.size === 0 || ui.view === "work" ? "work" : "overview";
        // A row the visitor filled in before signing in becomes a new record, with its URL.
        const pending = takePendingAction();
        if (pending) {
          const base = initialSession();
          const rec = newRecord({
            ...base,
            profileMode: pending.action === "upload" ? "upload" : "manual",
            jdRaw: pending.jd || base.jdRaw,
          });
          rec.url = pending.url;
          apps = [...apps, rec];
          activeId = rec.id;
          view = pending.action === "apply" ? "overview" : "work";
        }
        setStore({ apps, activeId, view });
        setLoaded(true);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load your applications.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [anonymous]);

  // Save changes to the database shortly after the last edit.
  useEffect(() => {
    if (!loaded) return;
    saveUi({ activeId: store.activeId, view: store.view });
    const t = setTimeout(async () => {
      if (anonymous) {
        saveAnonApps(store.apps);
        setSaveError(null);
        return;
      }
      try {
        const ids = new Set(store.apps.map((a) => a.id));
        for (const a of store.apps) {
          const json = JSON.stringify(a);
          if (synced.current.get(a.id) === json) continue;
          await putApp(a);
          synced.current.set(a.id, json);
        }
        for (const id of [...synced.current.keys()]) {
          if (ids.has(id)) continue;
          await deleteAppRemote(id);
          synced.current.delete(id);
        }
        setSaveError(null);
      } catch (e) {
        setSaveError(e instanceof Error ? e.message : "Save failed.");
      }
    }, 800);
    return () => clearTimeout(t);
  }, [store, loaded, anonymous]);

  const activeApp: AppRecord | undefined = store.apps.find((a) => a.id === store.activeId);
  const session: Session = activeApp?.session ?? initialSession();
  /** Applies a change to the active application's working state. */
  const setSession = (fn: (s: Session) => Session) =>
    setStore((st) => ({
      ...st,
      apps: st.apps.map((a) => (a.id === st.activeId ? { ...a, updatedAt: Date.now(), session: fn(a.session) } : a)),
    }));
  /** Edits a record's role name, job URL and CV name (the CV name lives in the session). */
  const patchApp = (id: string, patch: { label?: string; url?: string; company?: string }) =>
    setStore((st) => ({
      ...st,
      apps: st.apps.map((a) => (a.id === id ? { ...a, ...patch, updatedAt: Date.now() } : a)),
    }));
  /** Changes one record's working session (its CVs). */
  const updateSession = (id: string, fn: (s: Session) => Session) =>
    setStore((st) => ({
      ...st,
      apps: st.apps.map((a) => (a.id === id ? { ...a, updatedAt: Date.now(), session: fn(a.session) } : a)),
    }));
  const busy = generating || refining;

  function openApp(id: string) {
    setError(null);
    setStore((st) => ({ ...st, activeId: id, view: "work" }));
  }
  /** Opens one CV of a record in the editor, making it the active CV. */
  function openCv(id: string, cvId: string) {
    setError(null);
    setStore((st) => ({
      ...st,
      activeId: id,
      view: "work",
      apps: st.apps.map((a) => {
        if (a.id !== id) return a;
        const active = listCvs(a.session).find((c) => c.active)?.id;
        return active === cvId ? a : { ...a, session: switchCv(a.session, cvId) };
      }),
    }));
  }
  /** Opens a record at the job-description step so a new CV can be tailored to that job. */
  function tailorApp(id: string) {
    setError(null);
    setStore((st) => ({
      ...st,
      activeId: id,
      view: "work",
      apps: st.apps.map((a) => {
        if (a.id !== id) return a;
        const step: Session["step"] = a.session.profile.experience.length > 0 ? 2 : 1;
        return { ...a, session: { ...a.session, step } };
      }),
    }));
  }
  function duplicateCv(id: string, cvId: string) {
    const app = store.apps.find((a) => a.id === id);
    const source = app && listCvs(app.session).find((c) => c.id === cvId);
    if (!source) return;
    const name = prompt("Name for the copy?", `${source.name} copy`);
    if (name?.trim()) updateSession(id, (s) => duplicateCvById(s, cvId, name.trim()));
  }
  function renameCvRow(id: string, cvId: string, name: string) {
    updateSession(id, (s) => renameCvById(s, cvId, name));
  }
  /** Deletes one CV. The record's last CV deletes the whole record. */
  function deleteCv(id: string, cvId: string) {
    const app = store.apps.find((a) => a.id === id);
    if (!app) return;
    if (listCvs(app.session).length <= 1) return deleteApp(id);
    const name = listCvs(app.session).find((c) => c.id === cvId)?.name ?? "this CV";
    if (confirm(`Delete "${name}"?`)) updateSession(id, (s) => removeCvById(s, cvId));
  }
  /** New record from the overview: with a parsed old CV, or blank to enter details by hand. */
  function createApp(profile?: CandidateProfile) {
    const rec = newRecord({ ...initialSession(), ...(profile ? { profile } : {}), profileMode: profile ? "upload" : "manual" });
    setError(null);
    setStore((st) => ({ apps: [...st.apps, rec], activeId: rec.id, view: "work" }));
  }
  function deleteApp(id: string) {
    const app = store.apps.find((a) => a.id === id);
    if (!app || !confirm(`Delete "${displayLabel(app)}" and its CV permanently?`)) return;
    setStore((st) => {
      const apps = st.apps.filter((a) => a.id !== id);
      if (apps.length === 0) {
        const rec = newRecord();
        return { apps: [rec], activeId: rec.id, view: "work" };
      }
      return { ...st, apps, activeId: st.activeId === id ? apps[0].id : st.activeId };
    });
  }

  const update = (patch: Partial<Session>) => setSession((s) => ({ ...s, ...patch }));

  /**
   * The CV is a snapshot from generation time, so facts edited on the profile
   * page afterwards (e.g. a new certification) must be copied into it when the
   * CV view opens. Without this they were invisible, and the next CV edit
   * synced the stale CV back over the profile, deleting them.
   */
  function goToStep(step: Session["step"]) {
    setSession((s) => {
      const current = s.history[s.historyIndex];
      if (step !== 3 || !current) return { ...s, step };
      const synced = applyProfileFacts(current, cleanProfile(s.profile));
      if (JSON.stringify(synced) === JSON.stringify(current)) return { ...s, step };
      const history = [...s.history.slice(0, s.historyIndex + 1), synced].slice(-MAX_HISTORY);
      return { ...s, step, history, historyIndex: history.length - 1 };
    });
  }
  const cv = session.history[session.historyIndex] ?? null;
  // The score, JD table and checklist follow the CV as it is now, so edits and chat refines show at once.
  const liveScoreAfter: ScoreReport | null = cv && session.jd && session.scoreAfter ? buildRuleScore(cv, session.jd) : session.scoreAfter ?? null;
  const liveKeywords = cv && session.jd ? jdMatchScore(cv, session.jd) : null;

  // Re-measure the page count whenever the CV changes (debounced; renders the real PDF).
  useEffect(() => {
    if (!cv) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        const n = await countPages(cv);
        if (!cancelled) setPageCount(n);
      } catch {
        if (!cancelled) setPageCount(null);
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [cv]);

  function pushVersion(next: TailoredCV, extra: Partial<Session> = {}) {
    setSession((s) => {
      const history = [...s.history.slice(0, s.historyIndex + 1), next].slice(-MAX_HISTORY);
      return { ...s, ...extra, history, historyIndex: history.length - 1 };
    });
  }

  function goToVersion(index: number) {
    setSession((s) => ({
      ...s,
      historyIndex: index,
      profile: syncProfileFromCv(cleanProfile(s.profile), s.history[index]),
    }));
  }

  /** Builds a CV from the profile, or (tailor mode) rewrites the given existing CV to mirror the JD. */
  async function generate(baseCv?: TailoredCV | null) {
    if (!session.jd) return;
    setError(null);
    setGenerating(true);
    try {
      const res = await postJson<{ cv: TailoredCV; warnings: string[] }>("/api/generate", {
        profile: cleanProfile(session.profile),
        jd: session.jd,
        jdRaw: session.jdRaw,
        ...(baseCv ? { baseCv } : {}),
      });
      // Keep the user's formatting and extra sections; generation only rewrites the content.
      // Tailored CVs are capped at TAILORED_MAX_PAGES unless the user already set their own limit.
      const layout = { ...cv?.layout, maxPages: cv?.layout?.maxPages ?? TAILORED_MAX_PAGES };
      const next: TailoredCV = { ...res.cv, layout, customSections: cv?.customSections };
      pushVersion(next, { step: 3, warnings: res.warnings, chat: [], scoreAfter: null });
      void fitToPageLimit(next);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGenerating(false);
    }
  }

  /** Scores the tailored CV against the JD (shown next to the before score). */
  async function scoreCv(target: TailoredCV | null = cv) {
    if (!target || !session.jd) return;
    setScoring(true);
    try {
      const res = await postJson<{ report: ScoreReport }>("/api/score", {
        cv: target,
        jd: session.jd,
        jdRaw: session.jdRaw,
      });
      update({ scoreAfter: res.report });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setScoring(false);
    }
  }

  async function refine(instruction: string) {
    if (!cv) return;
    const history = session.chat
      .filter((m) => m.role !== "error")
      .map((m) => ({
        role: m.role as "user" | "assistant",
        text: m.changes?.length ? `${m.text}\n(Changes made: ${m.changes.join("; ")})` : m.text,
      }));
    const chat: ChatMessage[] = [...session.chat, { role: "user", text: instruction }];
    update({ chat });
    setRefining(true);
    try {
      const res = await postJson<{
        reply: string;
        changed: boolean;
        changes: string[];
        cv?: TailoredCV;
        warnings: string[];
      }>("/api/refine", {
        cv,
        profile: cleanProfile(session.profile),
        jdRaw: session.jdRaw,
        instruction,
        history,
        pageCount: pageCount ?? undefined,
      });
      if (res.changed && res.cv) {
        const reply: ChatMessage = {
          role: "assistant",
          text: res.reply || "Done.",
          changes: res.changes.length ? res.changes : ["CV updated"],
          before: cv,
        };
        // Chat can change any fact (roles, education, certifications…); keep the profile in step.
        pushVersion(res.cv, {
          warnings: res.warnings,
          chat: [...chat, reply],
          profile: syncProfileFromCv(cleanProfile(session.profile), res.cv),
        });
        setRefining(false);
        await fitToPageLimit(res.cv);
      } else {
        update({ chat: [...chat, { role: "assistant", text: res.reply }] });
      }
    } catch (e) {
      update({ chat: [...chat, { role: "error", text: (e as Error).message }] });
    } finally {
      setRefining(false);
    }
  }

  async function countPages(target: TailoredCV) {
    const { countPdfPages } = await import("@/lib/export/pdf");
    return countPdfPages(target);
  }

  /**
   * Makes the CV fit layout.maxPages, measured on the real PDF:
   * 1. pick the roomiest layout (original → progressively tighter spacing/margins/font) that fits;
   * 2. if even the tightest layout is too long, ask the AI to condense the content (max 2 rounds), then repeat 1.
   * The result is one new version with a chat message listing what changed (revertable).
   */
  async function fitToPageLimit(start: TailoredCV) {
    const max = resolveLayout(start.layout).maxPages;
    if (!max) return;
    setRefining(true);
    setBusyText(`Checking the ${max}-page limit…`);
    try {
      const startLayout = resolveLayout(start.layout);
      const startPages = await countPages(start);
      if (startPages <= max) return;

      const contentChanges: string[] = [];
      let content = start;
      let result: { cv: TailoredCV; pages: number } | null = null;

      for (let round = 0; ; round++) {
        // Roomiest layout first; stop at the first one that fits.
        const candidates = [content, ...tighteningSteps(resolveLayout(content.layout)).map((st) => withLayout(content, st.patch))];
        let tightest = { cv: content, pages: Infinity };
        for (const candidate of candidates) {
          setBusyText(`Fitting to ${max} page${max > 1 ? "s" : ""}: adjusting layout…`);
          const pages = await countPages(candidate);
          tightest = { cv: candidate, pages };
          if (pages <= max) break;
        }
        result = tightest;
        if (tightest.pages <= max || round >= 2) break;

        // Layout alone isn't enough: ask the AI to cut content (from the tightest layout, with the real page count).
        setBusyText(`Fitting to ${max} page${max > 1 ? "s" : ""}: asking the AI to condense (currently ${tightest.pages} pages)…`);
        const cut = Math.min(60, Math.round(((tightest.pages - max) / tightest.pages) * 100) + 8);
        const res = await postJson<{ changed: boolean; changes: string[]; cv?: TailoredCV }>("/api/refine", {
          cv: tightest.cv,
          profile: cleanProfile(session.profile),
          jdRaw: session.jdRaw,
          history: [],
          pageCount: tightest.pages,
          instruction: `The CV renders as ${tightest.pages} pages but the page limit (layout.maxPages) is ${max}. Spacing, margins and font size are already as tight as allowed. Shorten the CONTENT so it fits on ${max} page(s): cut roughly ${cut}% of the text. Prioritise: shorten the summary to 2-3 lines; remove the weakest or most redundant bullets from older roles first (keep at least 2 bullets per role); tighten long bullets to one line; trim long skill lists to JD-relevant items; shorten custom sections. Never remove roles, employers, dates, education or certifications, and keep the quantified bullets. Keep the layout exactly as it is. List what you cut in "changes".`,
        });
        if (!res.changed || !res.cv) break;
        contentChanges.push(...res.changes);
        // Restore the original roomier layout; the next loop re-tightens only as much as needed.
        content = { ...res.cv, layout: start.layout };
      }

      if (!result) return;
      const fits = result.pages <= max;
      const changes = [...describeLayoutChange(startLayout, resolveLayout(result.cv.layout)), ...contentChanges];
      const text = fits
        ? `Fitted to ${max} page${max > 1 ? "s" : ""} (was ${startPages}).`
        : `I couldn't get it down to ${max} page${max > 1 ? "s" : ""} without removing roles or facts. It's now ${result.pages} pages (was ${startPages}). Tell me what to drop, e.g. "remove the oldest role" or "hide certifications".`;
      if (changes.length === 0) {
        setSession((s) => ({ ...s, chat: [...s.chat, { role: "assistant", text }] }));
        return;
      }
      const fitted = result.cv;
      setSession((s) => {
        const history = [...s.history.slice(0, s.historyIndex + 1), fitted].slice(-MAX_HISTORY);
        return {
          ...s,
          history,
          historyIndex: history.length - 1,
          profile: syncProfileFromCv(cleanProfile(s.profile), fitted),
          chat: [...s.chat, { role: "assistant", text, changes, before: start }],
        };
      });
    } catch (e) {
      setSession((s) => ({ ...s, chat: [...s.chat, { role: "error", text: `Page fitting failed: ${(e as Error).message}` }] }));
    } finally {
      setRefining(false);
      setBusyText(null);
    }
  }

  function revertChatChange(messageIndex: number) {
    const msg = session.chat[messageIndex];
    if (!msg?.before) return;
    // Mark this change and any later ones as reverted, then restore the earlier CV as a new version.
    const chat = session.chat.map((m, i) => (i >= messageIndex && m.changes ? { ...m, reverted: true } : m));
    pushVersion(msg.before, {
      chat: [...chat, { role: "assistant", text: "Reverted. Your CV is back to how it was before that change." }],
      profile: syncProfileFromCv(cleanProfile(session.profile), msg.before),
    });
  }

  async function exportAs(kind: "pdf" | "docx" | "text") {
    if (!cv) return;
    if (anonymous) return requireLogin();
    const base = fileBaseName(cv, session.jd?.jobTitle || session.profile.headlineTitle);
    try {
      if (kind === "pdf") {
        const { cvToPdf } = await import("@/lib/export/pdf");
        downloadBlob(await cvToPdf(cv), `${base}.pdf`);
      } else if (kind === "docx") {
        const { cvToDocx } = await import("@/lib/export/docx");
        downloadBlob(await cvToDocx(cv), `${base}.docx`);
      } else {
        await navigator.clipboard.writeText(cvToPlainText(cv));
        alert("CV copied to clipboard.");
      }
    } catch (e) {
      setError(`Export failed: ${(e as Error).message}`);
    }
  }

  function clearAll() {
    if (!confirm("Delete ALL applications, profiles and generated CVs from this browser?")) return;
    const rec = newRecord();
    setStore({ apps: [rec], activeId: rec.id, view: "work" });
    setError(null);
  }

  // Full-screen loader while the app works on the CV, so nothing changes under the user mid-request.
  const profileReady = Boolean(session.profile.personal.name.trim() && cleanProfile(session.profile).experience.length > 0);
  const loaderText = generating
    ? "Creating your tailored CV…"
    : refining
      ? busyText ?? "Updating your CV…"
      : scoring
        ? "Scoring your CV…"
        : null;

  if (!loaded) {
    return (
      <div className="p-6 text-sm text-slate-600">{error ?? "Loading your applications…"}</div>
    );
  }

  const maxPages = cv ? resolveLayout(cv.layout).maxPages : undefined;
  const unverified = cv?.experience.flatMap((e) => e.bullets).filter((b) => b.source === "ai_suggested").length ?? 0;

  return (
    <div className={store.view === "overview" ? "flex h-dvh flex-col overflow-hidden" : "min-h-screen"}>
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/80 backdrop-blur">
        <div className={`${page("max-w-7xl")} flex flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-8`}>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-600 text-sm font-bold text-white">
              CV
            </span>
            <h1 className="text-base font-bold tracking-tight text-slate-900">{APP_NAME}</h1>
            {saveError && (
              <span className="ml-2 rounded bg-red-50 px-2 py-0.5 text-xs text-red-700" role="alert">
                Not saved: {saveError} Retrying on next change.
              </span>
            )}
          </div>
          <nav className="flex flex-wrap items-center gap-1 text-sm">
            <button
              type="button"
              disabled={busy}
              onClick={() => setStore((st) => ({ ...st, view: "overview" }))}
              className={`rounded-full px-3.5 py-1.5 font-medium transition-colors ${
                store.view === "overview" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100 disabled:text-slate-300"
              }`}
            >
              My CVs ({store.apps.length})
            </button>
            {store.view === "work" && <span className="mx-1 h-5 w-px bg-slate-200" />}
            {store.view === "work" && STEPS.map((label, i) => {
              const n = (i + 1) as 1 | 2 | 3;
              const enabled = n === 1 || (n === 2 && session.profile.experience.length > 0) || (n === 3 && cv);
              const done = session.step > n;
              return (
                <button
                  key={label}
                  type="button"
                  disabled={!enabled}
                  onClick={() => goToStep(n)}
                  className={`flex items-center gap-2 rounded-full px-3 py-1.5 font-medium transition-colors ${
                    session.step === n ? "bg-green-50 text-green-700" : "text-slate-600 hover:bg-slate-100 disabled:text-slate-300"
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-xs ${
                      session.step === n ? "bg-green-600 text-white" : done ? "bg-green-500 text-white" : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {done ? "✓" : n}
                  </span>
                  {label}
                </button>
              );
            })}
          </nav>
          {anonymous || !signOutAction ? (
            <>
              <form ref={signInFormRef} action={signInAction} className="hidden" aria-hidden />
              <button
                type="button"
                onClick={requireLogin}
                className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-green-700"
              >
                Log in
              </button>
            </>
          ) : (
            <AccountMenu
              user={user}
              onProfile={() => setStore((st) => ({ ...st, view: "profile" }))}
              onSignOut={signOutAction}
            />
          )}
        </div>
      </header>

      <FullScreenLoader text={loaderText} />

      <main
        className={
          store.view === "overview"
            ? "flex min-h-0 w-full flex-1 flex-col overflow-hidden px-4 py-4 md:px-8"
            : `${page("max-w-7xl")} px-4 py-6 md:px-8`
        }
      >
        <div className={store.view === "overview" ? "shrink-0" : "mb-4"}>
          <ErrorBox message={error} />
        </div>

        {store.view === "profile" && (
          <ProfilePage
            user={user}
            details={details}
            onSave={async (d) => {
              setDetails(d);
              try {
                await saveProfileDetails(d);
              } catch (e) {
                setError(e instanceof Error ? e.message : "Could not save your profile.");
              }
            }}
            onBack={() => setStore((st) => ({ ...st, view: "overview" }))}
            onClearAll={clearAll}
            fullWidth={fullWidth}
            onFullWidthChange={changeWidth}
          />
        )}

        {store.view === "overview" && (
          <Overview
            apps={store.apps}
            onNew={() => createApp()}
            onTailor={tailorApp}
            onOpenCv={openCv}
            onEdit={patchApp}
            onRenameCv={renameCvRow}
            onDuplicateCv={duplicateCv}
            onDeleteCv={deleteCv}
            onDownloadRequested={anonymous ? requireLogin : undefined}
          />
        )}

        {store.view === "work" && activeApp && (
          <div className="mb-4 flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-3">
            <Field label="Working on" className="min-w-[200px]">
              <select
                value={activeApp.id}
                disabled={busy}
                onChange={(e) => openApp(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500 disabled:opacity-60"
              >
                {store.apps.map((a) => (
                  <option key={a.id} value={a.id}>
                    {displayLabel(a)}
                    {a.session.history.length === 0 ? " (no CV yet)" : ""}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Label" className="min-w-[200px] flex-1">
              <Input
                value={activeApp.label}
                placeholder="e.g. Acme – Senior Engineer"
                onChange={(e) => patchApp(activeApp.id, { label: e.target.value })}
              />
            </Field>
            <Field label="Job application URL" className="min-w-[240px] flex-[2]">
              <Input
                value={activeApp.url}
                placeholder="https://company.com/jobs/123"
                onChange={(e) => patchApp(activeApp.id, { url: e.target.value })}
              />
            </Field>
            {safeUrl(activeApp.url) && (
              <a
                href={safeUrl(activeApp.url)!}
                target="_blank"
                rel="noopener noreferrer"
                className="pb-2 text-sm text-green-600 hover:underline"
              >
                Open ↗
              </a>
            )}
          </div>
        )}

        {store.view === "work" && session.step === 1 && (
          // Screen 1: profile (upload or enter), job description, scores and one centred create button.
          <div className={`${page("max-w-4xl")} flex flex-col gap-8`}>
            <ProfileStep
              key={activeApp?.id}
              initialTab={session.profileMode}
              profile={session.profile}
              onChange={(profile) => update({ profile })}
              onNext={() => goToStep(2)}
              hideNext
            />
            <JdStep
              jdRaw={session.jdRaw}
              jd={session.jd}
              onChange={(jdRaw, jd) => update({ jdRaw, jd })}
              onBack={() => goToStep(1)}
              onGenerate={() => generate()}
              generating={generating}
              profile={cleanProfile(session.profile)}
              scoreBefore={session.scoreBefore}
              onScoreBefore={(scoreBefore) => update({ scoreBefore })}
              hideNav
            />
            <div className="flex flex-col items-start gap-2 pb-8">
              <Button
                onClick={() => generate()}
                disabled={!session.jd || generating || !profileReady}
                className="w-full max-w-xl px-8 py-3 text-base"
              >
                {generating ? "Creating your CV…" : "Create CV"}
              </Button>
              {!profileReady && <p className="text-xs text-slate-400">Add your name and at least one work experience entry first.</p>}
              {!session.jd && profileReady && <p className="text-xs text-slate-400">Fetch or paste the job description to continue.</p>}
            </div>
          </div>
        )}

        {store.view === "work" && session.step === 2 && (
          <div className={page("max-w-4xl")}>
            <JdStep
              jdRaw={session.jdRaw}
              jd={session.jd}
              onChange={(jdRaw, jd) => update({ jdRaw, jd })}
              onBack={() => update({ step: 1 })}
              onGenerate={generate}
              generating={generating}
              profile={cleanProfile(session.profile)}
              scoreBefore={session.scoreBefore}
              onScoreBefore={(scoreBefore) => update({ scoreBefore })}
            />
          </div>
        )}

        {store.view === "work" && session.step === 3 && cv && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[360px_1fr]">
            <aside className="flex flex-col gap-4 lg:sticky lg:top-4 lg:h-[calc(100vh-6rem)]">
              <div className="min-h-[320px] flex-1">
                <ChatPanel
                  messages={session.chat}
                  busy={refining}
                  busyText={busyText}
                  onSend={refine}
                  onRevert={revertChatChange}
                  onClear={() => update({ chat: [] })}
                />
              </div>
            </aside>

            <section className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button
                  variant={showLayout ? "primary" : "secondary"}
                  onClick={() => setShowLayout(!showLayout)}
                  title="Change the page's font, size, spacing, margins and section order"
                >
                  Layout &amp; spacing
                </Button>
                <Button variant="secondary" disabled={busy} onClick={() => pushVersion(cv)} title="Adds a restore point to this CV's history">
                  Save version
                </Button>
                <Button variant="secondary" onClick={() => exportAs("docx")}>
                  Download Word
                </Button>
                <Button onClick={() => exportAs("pdf")}>Download PDF</Button>
              </div>

              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-[0_1px_3px_rgba(15,23,42,.06)]">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">CV</span>
                {listCvs(session).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    disabled={busy}
                    onClick={() => setSession((s) => switchCv(s, c.id))}
                    className={`rounded-full px-3 py-1 text-sm font-medium transition-colors ${
                      c.active ? "bg-green-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
                <Button
                  variant="ghost"
                  disabled={busy}
                  onClick={() => {
                    const name = prompt("Name for the new CV (a copy of this one)?", `CV ${listCvs(session).length + 1}`);
                    if (name?.trim()) setSession((s) => addCv(s, name.trim(), true));
                  }}
                >
                  + Duplicate
                </Button>
                <Button
                  variant="ghost"
                  disabled={busy}
                  onClick={() => {
                    const name = prompt("Name for the new blank CV (generated from your profile + JD)?", `CV ${listCvs(session).length + 1}`);
                    if (name?.trim()) setSession((s) => addCv(s, name.trim(), false));
                  }}
                >
                  + New from profile
                </Button>
                <Button
                  variant="ghost"
                  disabled={busy}
                  onClick={() => {
                    const name = prompt("Rename this CV", session.cvName || "CV 1");
                    if (name?.trim()) setSession((s) => renameCv(s, name.trim()));
                  }}
                >
                  Rename
                </Button>
                {listCvs(session).length > 1 && (
                  <Button
                    variant="danger"
                    disabled={busy}
                    onClick={() => confirm(`Delete "${session.cvName || "CV 1"}"?`) && setSession((s) => deleteActiveCv(s))}
                  >
                    Delete
                  </Button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  disabled={session.historyIndex <= 0}
                  onClick={() => goToVersion(session.historyIndex - 1)}
                >
                  Undo
                </Button>
                <Button
                  variant="secondary"
                  disabled={session.historyIndex >= session.history.length - 1}
                  onClick={() => goToVersion(session.historyIndex + 1)}
                >
                  Redo
                </Button>
                <span className="text-xs text-slate-400">
                  Version {session.historyIndex + 1} of {session.history.length}
                </span>
                <div className="flex-1" />
                <PageBadge pages={pageCount} max={maxPages} />
                {pageCount !== null && maxPages !== undefined && pageCount > maxPages && (
                  <Button variant="secondary" disabled={refining} onClick={() => fitToPageLimit(cv)}>
                    Fit to {maxPages} page{maxPages > 1 ? "s" : ""}
                  </Button>
                )}
                <Button variant="secondary" onClick={() => generate(cv)} disabled={generating} title="Rewrite this CV to mirror the JD: JD wording, relevant skills first, unrelated skills removed. Facts are kept.">
                  {generating ? "Tailoring…" : "Tailor to JD"}
                </Button>
                <Button variant="secondary" onClick={() => generate()} disabled={generating}>
                  {generating ? "Regenerating…" : "Regenerate"}
                </Button>
                <Button variant="secondary" onClick={() => exportAs("text")}>
                  Copy text
                </Button>
              </div>

              {cleanProfile(session.profile).experience.length !== cv.experience.length && (
                <p className="rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-800">
                  Your profile has {cleanProfile(session.profile).experience.length} work experience entries but this CV
                  has {cv.experience.length}. Click <b>Regenerate</b> to rebuild the CV with your current roles.
                </p>
              )}
              {unverified > 0 && (
                <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  {unverified} bullet{unverified > 1 ? "s are" : " is"} AI-suggested. Check each one is true for you, then
                  click its badge to confirm (or edit/delete it). Pay special attention to the numbers in quantified bullets.
                </p>
              )}
              {session.warnings.length > 0 && (
                <details className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
                  <summary className="cursor-pointer">
                    For your info: {session.warnings.length} default CV guideline(s) not met (fine if you asked for it)
                  </summary>
                  <ul className="mt-2 list-disc pl-5 text-xs">
                    {session.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </details>
              )}

              {showLayout && (
                <LayoutPanel
                  cv={cv}
                  onClose={() => setShowLayout(false)}
                  onChange={(next) => {
                    pushVersion(next);
                    // A new or lower page limit applies right away.
                    const before = resolveLayout(cv.layout).maxPages;
                    const after = resolveLayout(next.layout).maxPages;
                    if (after && after !== before) void fitToPageLimit(next);
                  }}
                />
              )}

              {session.jd && (
                <Card>
                  <div className="flex flex-wrap items-center gap-5">
                    <Button onClick={() => scoreCv()} disabled={scoring} className="px-6 py-3 text-base">
                      {scoring ? "Scoring…" : liveScoreAfter ? "Refresh CV score" : "CV score"}
                    </Button>
                    {liveScoreAfter ? (
                      <>
                        <ScoreBadge label="JD match" score={liveScoreAfter.jdMatch} size={76} />
                        <ScoreBadge label="CV overall" score={liveScoreAfter.overall} size={76} />
                        <p className="min-w-[180px] flex-1 text-sm text-slate-700">{liveScoreAfter.verdict}</p>
                      </>
                    ) : (
                      <p className="text-sm text-slate-500">Score this CV against the job description to see your JD match and checklist.</p>
                    )}
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
                    <TagList label={`Keywords met (${liveKeywords?.matched.length ?? 0})`} items={liveKeywords?.matched ?? []} tone="green" />
                    <TagList label={`Keywords missing (${liveKeywords?.missing.length ?? 0})`} items={liveKeywords?.missing ?? []} tone="amber" />
                  </div>

                  {liveScoreAfter?.checks && liveScoreAfter.checks.length > 0 && (
                    <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
                      <div>
                        <p className="mb-1 text-xs font-medium text-slate-500">
                          Checklist passed ({liveScoreAfter.checks.filter((c) => c.pass).length})
                        </p>
                        <ul className="flex flex-col gap-1 text-xs text-slate-800">
                          {liveScoreAfter.checks.filter((c) => c.pass).map((c, i) => (
                            <li key={i}><span className="text-green-600">✓</span> {c.label}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="mb-1 text-xs font-medium text-slate-500">
                          Checklist failed ({liveScoreAfter.checks.filter((c) => !c.pass).length})
                        </p>
                        <ul className="flex flex-col gap-1 text-xs text-slate-800">
                          {liveScoreAfter.checks.filter((c) => !c.pass).map((c, i) => (
                            <li key={i}><span className="text-red-500">✗</span> {c.label}<span className="text-slate-400"> · {c.detail}</span></li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {liveScoreAfter && (
                    <details className="mt-5 rounded-2xl border border-slate-200 px-4 py-3">
                      <summary className="cursor-pointer text-sm font-medium text-slate-700">Full breakdown</summary>
                      <div className="mt-4">
                        <ScoreView report={liveScoreAfter} before={session.scoreBefore} />
                      </div>
                    </details>
                  )}
                </Card>
              )}

              <p className="text-xs text-slate-400">
                Hover a section for <b>✎ Edit</b> and <b>✨ AI suggest</b>. You can also click any text to edit it in place.
              </p>
              <CvEditor
                cv={cv}
                aiContext={{ profile: cleanProfile(session.profile), jdRaw: session.jdRaw }}
                onChange={(next) =>
                  // Keep profile facts in step with manual edits so later AI calls don't revert them.
                  pushVersion(next, { profile: syncProfileFromCv(cleanProfile(session.profile), next) })
                }
              />
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

function PageBadge({ pages, max }: { pages: number | null; max?: number }) {
  if (pages === null) return <span className="text-xs text-slate-400">Measuring pages…</span>;
  const over = max !== undefined && pages > max;
  return (
    <span
      className={`rounded-md px-2 py-1 text-xs font-medium ${over ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-700"}`}
      title="Page count of the PDF export"
    >
      {pages} page{pages > 1 ? "s" : ""}
      {max !== undefined && ` / limit ${max}`}
    </span>
  );
}
