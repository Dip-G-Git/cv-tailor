"use client";

import { useState } from "react";
import { type AppRecord, currentCv, displayLabel, listCvs, safeUrl } from "@/lib/applications";
import { downloadBlob, fileBaseName } from "@/lib/export/format";
import { Button, Card, ErrorBox, Field, Input } from "./ui";

type Patch = { label?: string; url?: string; cvName?: string };

type Props = {
  apps: AppRecord[];
  /** Opens a CV in the editor (screen 2). */
  onOpen: (id: string) => void;
  /** Opens the create page (screen 1) with a blank CV. */
  onNew: () => void;
  onDelete: (id: string) => void;
  onEdit: (id: string, patch: Patch) => void;
};

/** One row per CV: three editable fields, then the actions for that CV. */
export function Overview({ apps, onOpen, onNew, onDelete, onEdit }: Props) {
  const sorted = [...apps].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight text-slate-900">My CVs</h2>
          <p className="mt-1 text-sm text-slate-500">One CV per job. Edit a row, save it, then open the CV to tailor it.</p>
        </div>
        <Button onClick={onNew}>+ Create CV</Button>
      </div>

      <div className="flex flex-col gap-4">
        {sorted.length === 0 && <p className="text-sm text-slate-500">No CVs yet. Create your first one.</p>}
        {sorted.map((app) => (
          <CvRow key={app.id} app={app} onOpen={onOpen} onEdit={onEdit} onDelete={onDelete} />
        ))}
      </div>
    </div>
  );
}

function CvRow({
  app,
  onOpen,
  onEdit,
  onDelete,
}: {
  app: AppRecord;
  onOpen: (id: string) => void;
  onEdit: (id: string, patch: Patch) => void;
  onDelete: (id: string) => void;
}) {
  const saved = { label: app.label, cvName: app.session.cvName ?? "", url: app.url };
  const [draft, setDraft] = useState(saved);
  const [rowError, setRowError] = useState<string | null>(null);
  const dirty = draft.label !== saved.label || draft.cvName !== saved.cvName || draft.url !== saved.url;
  const cv = currentCv(app);
  const link = safeUrl(app.url);
  const cvs = listCvs(app.session);
  const jobTitle = app.session.jd?.jobTitle || app.session.profile.headlineTitle;

  async function download(kind: "pdf" | "docx") {
    if (!cv) return;
    setRowError(null);
    const base = fileBaseName(cv, jobTitle);
    try {
      if (kind === "pdf") {
        const { cvToPdf } = await import("@/lib/export/pdf");
        downloadBlob(await cvToPdf(cv), `${base}.pdf`);
      } else {
        const { cvToDocx } = await import("@/lib/export/docx");
        downloadBlob(await cvToDocx(cv), `${base}.docx`);
      }
    } catch (e) {
      setRowError(`Download failed: ${(e as Error).message}`);
    }
  }

  return (
    <Card>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_1.3fr]">
        <Field label="Role name">
          <Input
            value={draft.label}
            placeholder={displayLabel({ ...app, label: "" })}
            onChange={(e) => setDraft({ ...draft, label: e.target.value })}
          />
        </Field>
        <Field label="CV name">
          <Input
            value={draft.cvName}
            placeholder="CV 1"
            onChange={(e) => setDraft({ ...draft, cvName: e.target.value })}
          />
        </Field>
        <Field label="Job application URL (optional)">
          <Input
            value={draft.url}
            placeholder="https://company.com/jobs/123"
            onChange={(e) => setDraft({ ...draft, url: e.target.value })}
          />
        </Field>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
        <Button disabled={!dirty} onClick={() => onEdit(app.id, { ...draft, cvName: draft.cvName.trim() })}>
          Save
        </Button>
        <Button variant="secondary" onClick={() => onOpen(app.id)}>
          Edit CV
        </Button>
        <Button variant="secondary" disabled={!cv} onClick={() => download("docx")}>
          Word
        </Button>
        <Button variant="secondary" disabled={!cv} onClick={() => download("pdf")}>
          PDF
        </Button>
        {link ? (
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:border-slate-900"
          >
            Apply for job ↗
          </a>
        ) : (
          <span className="inline-flex cursor-not-allowed items-center rounded-full border border-slate-200 px-4 py-2 text-sm text-slate-400">
            Apply for job
          </span>
        )}
        <div className="ml-auto">
          <Button variant="danger" onClick={() => onDelete(app.id)}>
            Delete
          </Button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <span>CVs for this role:</span>
        {cvs.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => onOpen(app.id)}
            className={`rounded-full px-2.5 py-0.5 font-medium ${c.active ? "bg-green-50 text-green-700" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
          >
            {c.name}
          </button>
        ))}
        {cv && <span className="ml-auto">Updated {new Date(app.updatedAt).toLocaleDateString()}</span>}
      </div>
      <div className="mt-2">
        <ErrorBox message={rowError} />
      </div>
    </Card>
  );
}
