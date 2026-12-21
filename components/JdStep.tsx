"use client";

import { useState } from "react";
import { postJson } from "@/lib/client/api";
import type { CandidateProfile, JDProfile, ScoreReport } from "@/lib/schemas";
import { ScoreView } from "./ScoreView";
import { Button, Card, ErrorBox, Field, Input, Spinner, Textarea } from "./ui";

type Props = {
  jdRaw: string;
  jd: JDProfile | null;
  onChange: (raw: string, jd: JDProfile | null) => void;
  onBack: () => void;
  onGenerate: () => void;
  generating: boolean;
  /** Original CV (profile) so it can be scored against the JD before tailoring. */
  profile: CandidateProfile;
  scoreBefore?: ScoreReport | null;
  onScoreBefore: (r: ScoreReport | null) => void;
  /** Hide Back and the generate button when the page has its own create button. */
  hideNav?: boolean;
};

export function JdStep({ jdRaw, jd, onChange, onBack, onGenerate, generating, profile, scoreBefore, onScoreBefore, hideNav = false }: Props) {
  const [scoring, setScoring] = useState(false);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function analyze(payload: { text?: string; url?: string }) {
    setError(null);
    setBusy(true);
    try {
      const res = await postJson<{ jd: JDProfile; raw: string }>("/api/parse-jd", payload);
      onChange(res.raw, res.jd);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function scoreOriginal() {
    if (!jd) return;
    setError(null);
    setScoring(true);
    try {
      const res = await postJson<{ report: ScoreReport }>("/api/score", { profile, jd, jdRaw });
      onScoreBefore(res.report);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setScoring(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Card title="Job description">
        <div className="flex flex-col gap-3">
          <div className="flex items-end gap-2">
            <Field label="Job posting URL" className="flex-1">
              <Input placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} />
            </Field>
            <Button variant="secondary" disabled={!url.trim() || busy} onClick={() => analyze({ url: url.trim() })}>
              Fetch
            </Button>
          </div>
          <p className="text-center text-xs text-slate-400">or paste the text</p>
          <Textarea
            rows={12}
            placeholder="Paste the full job description here…"
            value={jdRaw}
            onChange={(e) => {
              onChange(e.target.value, null);
              onScoreBefore(null);
            }}
          />
          <div className="flex justify-end">
            <Button variant="secondary" disabled={jdRaw.trim().length < 50 || busy} onClick={() => analyze({ text: jdRaw })}>
              {busy ? <Spinner /> : null} Analyze JD
            </Button>
          </div>
        </div>
      </Card>

      <ErrorBox message={error} />

      {jd && (
        <Card title={`Detected: ${jd.jobTitle || "Role"}${jd.company ? ` at ${jd.company}` : ""}`}>
          <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <TagList label="Must-have skills" items={jd.mustHaveSkills} />
            <TagList label="Nice-to-have" items={jd.niceToHaveSkills} />
            <TagList label="ATS keywords" items={jd.keywords} />
            <div>
              <p className="text-xs font-medium text-slate-500">Domain / seniority</p>
              <p className="text-slate-800">{[jd.domain, jd.seniority].filter(Boolean).join(" · ") || "—"}</p>
            </div>
          </div>
        </Card>
      )}

      {jd && (
        <Card
          title="Your current CV vs this job"
          actions={
            <Button variant="secondary" disabled={scoring || generating} onClick={scoreOriginal}>
              {scoring ? <Spinner /> : null} {scoreBefore ? "Re-score" : "Score my CV vs JD"}
            </Button>
          }
        >
          {scoreBefore ? (
            <ScoreView report={scoreBefore} />
          ) : (
            <p className="text-sm text-slate-500">
              Get a score, a requirement-by-requirement mismatch table and the top fixes before you tailor the CV.
            </p>
          )}
        </Card>
      )}

      {!hideNav && (
        <div className="flex justify-between">
          <Button variant="secondary" onClick={onBack}>
            ← Back
          </Button>
          <Button onClick={() => onGenerate()} disabled={!jd || generating}>
            {generating ? (
              <>
                <Spinner /> Generating CV (can take a minute)…
              </>
            ) : (
              "Transform to JD-matched CV →"
            )}
          </Button>
        </div>
      )}
    </div>
  );
}

export function TagList({ label, items, tone = "slate" }: { label: string; items: string[]; tone?: "slate" | "green" | "amber" }) {
  const colors = {
    slate: "bg-slate-100 text-slate-700",
    green: "bg-green-100 text-green-800",
    amber: "bg-amber-100 text-amber-800",
  };
  return (
    <div>
      <p className="mb-1 text-xs font-medium text-slate-500">{label}</p>
      <div className="flex flex-wrap gap-1">
        {items.length ? (
          items.map((s) => (
            <span key={s} className={`rounded px-1.5 py-0.5 text-xs ${colors[tone]}`}>
              {s}
            </span>
          ))
        ) : (
          <span className="text-xs text-slate-400">—</span>
        )}
      </div>
    </div>
  );
}
