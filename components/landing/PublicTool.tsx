"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { safeUrl } from "@/lib/applications";
import { parseAnonApps } from "@/lib/client/anonymous";
import { getAnonAppsRaw, subscribeAnonApps } from "@/lib/client/anonymousStore";
import { type JobSource, groupJobs, publicJobsFromApps } from "@/lib/publicJobs";
import { type PendingAction, savePendingAction } from "@/lib/pendingAction";

type Props = { signInAction: () => Promise<void> };

const BTN_PRIMARY =
  "rounded-full bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(37,99,235,.28)] transition-all hover:-translate-y-0.5 hover:bg-blue-700 active:scale-[.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none disabled:hover:translate-y-0";
const BTN_OUTLINE =
  "rounded-full border border-blue-600 bg-white px-5 py-2.5 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400 disabled:hover:bg-white";
const BTN_SMALL =
  "rounded-full border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-blue-600 hover:text-blue-700 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400 disabled:hover:border-slate-200 disabled:hover:text-slate-400";

/**
 * The public tool. Creating a CV opens the workspace, where a visitor can work without an account.
 * The job list is what this browser holds. Word and PDF ask for a login.
 */
export function PublicTool({ signInAction }: Props) {
  const router = useRouter();
  const [source, setSource] = useState<JobSource>("url");
  const [url, setUrl] = useState("");
  const [jd, setJd] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  // The visitor's saved work, read as a string so it updates when it changes and renders the same on the server.
  const raw = useSyncExternalStore(subscribeAnonApps, getAnonAppsRaw, () => "");
  const rows = useMemo(() => groupJobs(publicJobsFromApps(parseAnonApps(raw))), [raw]);

  const hasValue = source === "url" ? url.trim().length > 0 : jd.trim().length > 0;
  const link = source === "url" ? safeUrl(url) : null;

  /** Keeps the typed URL or job text, then opens the workspace, which applies it. */
  function start(action: PendingAction["action"]) {
    savePendingAction({ action, url: source === "url" ? url.trim() : "", jd: source === "jd" ? jd.trim() : "" });
    router.push("/work");
  }

  /** Edit and display open the workspace. Download asks for a login. */
  function openWorkspace() {
    router.push("/work");
  }

  /** Download asks the visitor to log in first. */
  function signInFirst() {
    formRef.current?.requestSubmit();
  }

  async function pasteJd() {
    try {
      const text = await navigator.clipboard.readText();
      setJd(text);
      setNote(null);
    } catch {
      setNote("Your browser blocked paste here. Click the box and press Ctrl or Cmd+V.");
    }
  }

  return (
    <div className="flex min-h-0 w-full flex-col gap-4">
      {/* Hidden form that starts Google sign-in. */}
      <form ref={formRef} action={signInAction} className="hidden" aria-hidden />

      {/* Input card */}
      <section className="shrink-0 rounded-3xl border border-slate-200 bg-white/95 p-4 shadow-[0_12px_40px_rgba(37,99,235,.10)] backdrop-blur sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={() => start("upload")} className={BTN_PRIMARY}>
            Upload CV to match job description
          </button>
          <button type="button" onClick={() => start("create")} className={BTN_OUTLINE}>
            Create new CV to match job description
          </button>
        </div>

        <fieldset className="mt-4">
          <legend className="sr-only">Job source</legend>
          <div className="flex flex-wrap gap-4 text-sm font-medium text-slate-700">
            <label className="flex cursor-pointer items-center gap-2">
              <input type="radio" name="jobSource" value="url" checked={source === "url"} onChange={() => setSource("url")} className="accent-blue-600" />
              Job application URL
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input type="radio" name="jobSource" value="jd" checked={source === "jd"} onChange={() => setSource("jd")} className="accent-blue-600" />
              Job description
            </label>
          </div>
        </fieldset>

        {source === "url" ? (
          <div className="mt-3 flex items-center gap-2">
            <input
              type="text"
              inputMode="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://company.com/jobs/123"
              aria-label="Job application URL"
              className="min-w-0 flex-1 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
            {link ? (
              <a href={link} target="_blank" rel="noopener noreferrer" aria-label="Open job application link" className={`${BTN_SMALL} shrink-0 py-2.5`}>
                Open link ↗
              </a>
            ) : (
              <span aria-disabled className="shrink-0 cursor-not-allowed rounded-full border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-400">
                Open link ↗
              </span>
            )}
          </div>
        ) : (
          <div className="mt-3 flex items-start gap-2">
            <textarea
              rows={3}
              value={jd}
              onChange={(e) => setJd(e.target.value)}
              placeholder="Paste the job description here"
              aria-label="Job description"
              className="min-w-0 flex-1 resize-none rounded-2xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
            <button type="button" onClick={pasteJd} className={`${BTN_SMALL} shrink-0`}>
              JD paste
            </button>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="min-h-[1rem] text-xs text-slate-500" role="status">
            {note ?? ""}
          </p>
          <button type="button" disabled={!hasValue} onClick={() => start("matched")} className={BTN_PRIMARY}>
            Create job-matched CV
          </button>
        </div>
      </section>

      {/* Job list: one row per job. Read-only: the job is shown, the actions below it. */}
      <section aria-label="Your jobs" className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white/95 shadow-[0_8px_30px_rgba(15,23,42,.06)]">
        <div className="hidden shrink-0 grid-cols-[1.6fr_1.2fr_1.2fr] gap-4 border-b border-slate-100 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 md:grid">
          <span>Job</span>
          <span>CV</span>
          <span>Actions</span>
        </div>
        <ul className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
          {rows.length === 0 && (
            <li className="grid grid-cols-1 gap-4 px-5 py-4 md:grid-cols-[1.6fr_1.2fr_1.2fr] md:items-center">
              <div className="rounded-2xl border border-dashed border-slate-300 px-4 py-3 text-sm text-slate-400">No job yet. Add a URL or description above.</div>
              <div className="flex gap-2">
                <button type="button" disabled className={BTN_SMALL}>Word</button>
                <button type="button" disabled className={BTN_SMALL}>PDF</button>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled className={BTN_SMALL}>Edit CV</button>
                <button type="button" disabled className={BTN_SMALL}>Apply Job</button>
              </div>
            </li>
          )}
          {rows.map((row) => {
            const key = `${row.source}:${row.value}`;
            const open = row.source === "url" ? safeUrl(row.value) : null;
            return (
              <li key={key} className="grid grid-cols-1 gap-4 px-5 py-4 md:grid-cols-[1.6fr_1.2fr_1.2fr] md:items-start">
                <div className="min-w-0">
                  <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500 md:hidden">Job</span>
                  {row.source === "url" ? (
                    <div className="flex items-center gap-2">
                      <input readOnly value={row.value} aria-label="Job application URL" className="min-w-0 flex-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700" />
                      {open && (
                        <a href={open} target="_blank" rel="noopener noreferrer" aria-label="Open job application link" className={`${BTN_SMALL} shrink-0`}>
                          Open ↗
                        </a>
                      )}
                    </div>
                  ) : (
                    <textarea readOnly rows={3} value={row.value} aria-label="Job description" className="w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700" />
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500 md:hidden">CV</span>
                  <div className="flex gap-2">
                    <button type="button" onClick={signInFirst} className={BTN_SMALL}>Word</button>
                    <button type="button" onClick={signInFirst} className={BTN_SMALL}>PDF</button>
                  </div>
                  <button type="button" onClick={openWorkspace} className={`${BTN_SMALL} self-start`}>
                    Display CV{row.cvs.length === 1 ? "" : "s"} ({row.cvs.length})
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="mb-1 block w-full text-xs font-semibold uppercase tracking-wider text-slate-500 md:hidden">Actions</span>
                  <button type="button" onClick={openWorkspace} className={BTN_SMALL}>Edit CV</button>
                  <button type="button" disabled={!open} onClick={() => open && window.open(open, "_blank", "noopener,noreferrer")} className={BTN_SMALL}>
                    Apply Job
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
