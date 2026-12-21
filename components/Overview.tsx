"use client";

import { useState } from "react";
import { type AppRecord, cvVersion, displayLabel, listCvs, safeUrl } from "@/lib/applications";
import { downloadBlob, fileBaseName } from "@/lib/export/format";
import { Button, Card, ErrorBox, Field, Input } from "./ui";

type Props = {
  apps: AppRecord[];
  /** Opens one CV of a record in the editor. */
  onOpenCv: (appId: string, cvId: string) => void;
  /** Opens the create page (screen 1) with a blank CV. */
  onNew: () => void;
  onEdit: (appId: string, patch: { label?: string; company?: string; url?: string }) => void;
  onRenameCv: (appId: string, cvId: string, name: string) => void;
  onDuplicateCv: (appId: string, cvId: string) => void;
  onDeleteCv: (appId: string, cvId: string) => void;
};

/**
 * The CV list: one row per CV. A record's role, company and URL are shared by all of its CVs,
 * so editing them on one row updates the others for the same role.
 */
export function Overview({ apps, onOpenCv, onNew, onEdit, onRenameCv, onDuplicateCv, onDeleteCv, fullWidth = false }: Props & { fullWidth?: boolean }) {
  const sorted = [...apps].sort((a, b) => b.updatedAt - a.updatedAt);
  const rows = sorted.flatMap((app) => listCvs(app.session).map((cv) => ({ app, cv })));

  return (
    <div className={`${fullWidth ? "w-full" : "mx-auto max-w-6xl"} flex flex-col gap-6`}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight text-slate-900">My CVs</h2>
          <p className="mt-1 text-sm text-slate-500">
            {rows.length} CV{rows.length === 1 ? "" : "s"}. Each job can have several CVs. Duplicate one to try a different version.
          </p>
        </div>
        <Button onClick={onNew}>+ Create CV</Button>
      </div>

      <div className="flex flex-col gap-4">
        {rows.length === 0 && <p className="text-sm text-slate-500">No CVs yet. Create your first one.</p>}
        {rows.map(({ app, cv }) => (
          <CvRow
            key={`${app.id}:${cv.id}`}
            app={app}
            cvId={cv.id}
            cvName={cv.name}
            sharedCount={listCvs(app.session).length}
            onOpenCv={onOpenCv}
            onEdit={onEdit}
            onRenameCv={onRenameCv}
            onDuplicateCv={onDuplicateCv}
            onDeleteCv={onDeleteCv}
          />
        ))}
      </div>
    </div>
  );
}

function CvRow({
  app,
  cvId,
  cvName,
  sharedCount,
  onOpenCv,
  onEdit,
  onRenameCv,
  onDuplicateCv,
  onDeleteCv,
}: {
  app: AppRecord;
  cvId: string;
  cvName: string;
  sharedCount: number;
  onOpenCv: (appId: string, cvId: string) => void;
  onEdit: (appId: string, patch: { label?: string; company?: string; url?: string }) => void;
  onRenameCv: (appId: string, cvId: string, name: string) => void;
  onDuplicateCv: (appId: string, cvId: string) => void;
  onDeleteCv: (appId: string, cvId: string) => void;
}) {
  const saved = { label: app.label, company: app.company ?? "", url: app.url, cvName };
  const [draft, setDraft] = useState(saved);
  const [rowError, setRowError] = useState<string | null>(null);
  const dirty = draft.label !== saved.label || draft.company !== saved.company || draft.url !== saved.url || draft.cvName !== saved.cvName;
  const cv = cvVersion(app.session, cvId);
  const link = safeUrl(app.url);
  const jobTitle = app.session.jd?.jobTitle || app.session.profile.headlineTitle;

  function save() {
    onEdit(app.id, { label: draft.label, company: draft.company.trim(), url: draft.url });
    if (draft.cvName.trim() && draft.cvName !== saved.cvName) onRenameCv(app.id, cvId, draft.cvName.trim());
  }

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
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1.3fr]">
        <Field label="Role name">
          <Input
            value={draft.label}
            placeholder={displayLabel({ ...app, label: "" })}
            onChange={(e) => setDraft({ ...draft, label: e.target.value })}
          />
        </Field>
        <Field label="Company name">
          <Input value={draft.company} placeholder="e.g. Acme Ltd" onChange={(e) => setDraft({ ...draft, company: e.target.value })} />
        </Field>
        <Field label="CV name">
          <Input value={draft.cvName} placeholder="CV 1" onChange={(e) => setDraft({ ...draft, cvName: e.target.value })} />
        </Field>
        <Field label="Job application URL (optional)">
          <Input value={draft.url} placeholder="https://company.com/jobs/123" onChange={(e) => setDraft({ ...draft, url: e.target.value })} />
        </Field>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
        <Button disabled={!dirty} onClick={save}>
          Save
        </Button>
        <Button variant="secondary" onClick={() => onOpenCv(app.id, cvId)}>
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
        <Button variant="secondary" onClick={() => onDuplicateCv(app.id, cvId)}>
          Duplicate
        </Button>
        <div className="ml-auto">
          <Button variant="danger" onClick={() => onDeleteCv(app.id, cvId)}>
            Delete
          </Button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
        {sharedCount > 1 && <span>Role, company and URL are shared by the {sharedCount} CVs for this role.</span>}
        <span className="ml-auto">Updated {new Date(app.updatedAt).toLocaleDateString()}</span>
      </div>
      <div className="mt-2">
        <ErrorBox message={rowError} />
      </div>
    </Card>
  );
}
