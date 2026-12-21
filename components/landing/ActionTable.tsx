"use client";

import { useRef, useState } from "react";
import { safeUrl } from "@/lib/applications";
import { savePendingAction, type PendingAction } from "@/lib/pendingAction";

type Props = { signInAction: () => Promise<void> };

/**
 * The one-row table at the centre of the landing page. Each action first asks the visitor to sign in
 * with Google, keeps the job URL they typed, and carries on to that action once they are signed in.
 */
export function ActionTable({ signInAction }: Props) {
  const [url, setUrl] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const link = safeUrl(url);

  function start(action: PendingAction["action"]) {
    savePendingAction({ action, url: url.trim() });
    formRef.current?.requestSubmit();
  }

  return (
    <div className="rounded-3xl border border-slate-200 bg-white/90 p-4 shadow-[0_12px_40px_rgba(22,163,74,.10)] backdrop-blur sm:p-5">
      {/* Hidden form that starts Google sign-in. The row actions submit it after saving what the visitor chose. */}
      <form ref={formRef} action={signInAction} className="hidden" aria-hidden />

      <div className="hidden grid-cols-[1.5fr_1.6fr_1fr_0.9fr] gap-4 px-2 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 md:grid">
        <span>Start</span>
        <span>Job application URL</span>
        <span>Your CV</span>
        <span>Apply</span>
      </div>

      <div className="grid gap-4 rounded-2xl border border-dashed border-green-300 bg-green-50/40 p-3 md:grid-cols-[1.5fr_1.6fr_1fr_0.9fr] md:items-center">
        {/* Start: upload a CV to match the job, or create a new CV */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 md:hidden">Start</span>
          <button
            type="button"
            onClick={() => start("upload")}
            className="rounded-full bg-green-600 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(22,163,74,.3)] transition-all hover:-translate-y-0.5 hover:bg-green-700 active:scale-[.98]"
          >
            Upload my CV to match job description
          </button>
          <button
            type="button"
            onClick={() => start("create")}
            className="rounded-full border border-green-600 bg-white px-4 py-2 text-sm font-semibold text-green-700 transition-colors hover:bg-green-50"
          >
            Create new CV
          </button>
        </div>

        {/* Job application URL: editable, with an open-link button */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 md:hidden">Job application URL</span>
          <div className="flex items-center gap-2">
            <input
              type="text"
              inputMode="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://company.com/jobs/123"
              aria-label="Job application URL"
              className="min-w-0 flex-1 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-200"
            />
            {link ? (
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open job application link"
                className="shrink-0 rounded-full border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 hover:border-green-600 hover:text-green-700"
              >
                Open ↗
              </a>
            ) : (
              <span aria-disabled className="shrink-0 cursor-not-allowed rounded-full border border-slate-200 px-3 py-2.5 text-sm text-slate-400">
                Open ↗
              </span>
            )}
          </div>
        </div>

        {/* Your CV: Word and PDF download, or the CV list once there are CVs */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 md:hidden">Your CV</span>
          <div className="flex gap-2">
            <button type="button" disabled title="Create a CV to download it" className="flex-1 cursor-not-allowed rounded-full border border-slate-200 px-3 py-2 text-sm text-slate-400">
              Word
            </button>
            <button type="button" disabled title="Create a CV to download it" className="flex-1 cursor-not-allowed rounded-full border border-slate-200 px-3 py-2 text-sm text-slate-400">
              PDF
            </button>
          </div>
          <p className="text-xs text-slate-500">Your CVs and downloads appear here.</p>
        </div>

        {/* Apply for job */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 md:hidden">Apply</span>
          <button
            type="button"
            disabled={!link}
            onClick={() => start("apply")}
            className="rounded-full bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            Apply for job
          </button>
          {!link && <p className="text-xs text-slate-500">Add a job URL to apply.</p>}
        </div>
      </div>
    </div>
  );
}
