"use client";

import type { ScoreReport } from "@/lib/schemas";

export function scoreColor(n: number) {
  return n >= 80 ? "#16a34a" : n >= 60 ? "#d97706" : "#dc2626";
}

export function ScoreBadge({ label, score, size = 88 }: { label: string; score: number; size?: number }) {
  const r = size / 2 - 7;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e2e8f0" strokeWidth={7} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={scoreColor(score)}
            strokeWidth={7}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - score / 100)}
            style={{ transition: "stroke-dashoffset .6s ease" }}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-2xl font-bold text-slate-900">{score}</span>
      </div>
      <span className="text-xs font-medium text-slate-500">{label}</span>
    </div>
  );
}

const STATUS = {
  met: "bg-green-100 text-green-800",
  partial: "bg-amber-100 text-amber-800",
  missing: "bg-red-100 text-red-800",
} as const;

/** Before/after scores, category bars and the JD mismatch table. */
export function ScoreView({ report, before }: { report: ScoreReport; before?: ScoreReport | null }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        {before && (
          <>
            <ScoreBadge label="Before" score={before.overall} />
            <span className="text-2xl text-slate-300">→</span>
          </>
        )}
        <ScoreBadge label={before ? "After" : "CV score"} score={report.overall} />
        <div title="Share of JD skills and keywords found in the CV. Separate from the CV score.">
          <ScoreBadge label="JD match" score={report.jdMatch} />
        </div>
        <p className="min-w-[200px] flex-1 text-sm text-slate-700">{report.verdict}</p>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {report.categories.map((c) => {
          const prev = before?.categories.find((b) => b.name === c.name)?.score;
          return (
            <div key={c.name} title={c.note}>
              <div className="flex justify-between text-xs text-slate-600">
                <span>{c.name}</span>
                <span>
                  {prev !== undefined && `${prev} → `}
                  {c.score}
                </span>
              </div>
              <div className="h-2 rounded bg-slate-100">
                <div className="h-2 rounded bg-indigo-500" style={{ width: `${c.score}%` }} />
              </div>
              <p className="mt-0.5 text-xs text-slate-400">{c.note}</p>
            </div>
          );
        })}
      </div>

      <div>
        <h4 className="mb-1 text-xs font-semibold text-slate-700">CV vs job description</h4>
        <div className="overflow-x-auto rounded-md border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="p-2">Requirement</th>
                <th className="p-2">Status</th>
                <th className="p-2">In your CV</th>
                <th className="p-2">Suggested fix</th>
              </tr>
            </thead>
            <tbody>
              {report.gaps.map((g, i) => (
                <tr key={i} className="border-t border-slate-100 align-top">
                  <td className="p-2 font-medium text-slate-800">{g.requirement}</td>
                  <td className="p-2">
                    <span className={`rounded px-1.5 py-0.5 ${STATUS[g.status]}`}>{g.status}</span>
                  </td>
                  <td className="p-2 text-slate-600">{g.evidence}</td>
                  <td className="p-2 text-slate-600">{g.suggestion}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {report.jdMissing && (
        <p className="text-xs text-slate-700">
          {report.jdMissing.length === 0 ? (
            <>
              <b>JD match 100%:</b> all {report.jdMatched?.length ?? 0} JD requirements appear in this CV.
            </>
          ) : (
            <>
              <b>JD match {report.jdMatch}%:</b> not in this CV ({report.jdMissing.length}): {report.jdMissing.join(", ")}. Only add these if
              you have the experience; the CV should not claim skills you lack.
            </>
          )}
        </p>
      )}

      {report.checks && report.checks.length > 0 && (
        <details className="rounded-lg border border-slate-200 px-3 py-2" open>
          <summary className="cursor-pointer text-xs font-semibold text-slate-700">
            Recruiter &amp; ATS checklist ({report.checks.filter((c) => c.pass).length}/{report.checks.length} passed)
          </summary>
          <ul className="mt-2 flex flex-col gap-1">
            {report.checks.map((c, i) => (
              <li key={i} className="flex gap-2 text-xs">
                <span className={c.pass ? "text-green-600" : "text-red-500"}>{c.pass ? "✓" : "✗"}</span>
                <span className="text-slate-800">{c.label}</span>
                <span className="text-slate-400">· {c.detail}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      {report.topFixes.length > 0 && (
        <div>
          <h4 className="mb-1 text-xs font-semibold text-slate-700">Top fixes</h4>
          <ol className="list-decimal pl-5 text-xs text-slate-600">
            {report.topFixes.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ol>
        </div>
      )}
      <p className="text-xs text-slate-400">
        CV score = 50% AI review + 50% rule-based recruiter/ATS checks. JD match = share of JD skills and keywords found in the CV (rule-based). Both are estimates and can&apos;t guarantee shortlisting.
      </p>
    </div>
  );
}
