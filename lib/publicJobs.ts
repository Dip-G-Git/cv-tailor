import { type AppRecord, listCvs } from "@/lib/applications";

/**
 * Rows of the public tool: one per job, keyed by its URL or its job description text.
 * Several CVs for the same job are grouped under one row.
 */
export type JobSource = "url" | "jd";
export type PublicCvRef = { id: string; name: string };
export type PublicJob = { source: JobSource; value: string; cvs: PublicCvRef[] };

/** The key that makes a row unique: the job URL without its #fragment, or the job text with spacing and case ignored. */
export function jobKey(source: JobSource, value: string): string {
  const v = value.trim();
  if (source === "url") {
    try {
      const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
      u.hash = "";
      return `url:${u.toString().replace(/\/+$/, "")}`.toLowerCase();
    } catch {
      return `url:${v.toLowerCase()}`;
    }
  }
  return `jd:${v.replace(/\s+/g, " ").toLowerCase()}`;
}

/** Groups CVs so each job URL or job description has exactly one row, with all its CVs under it. */
export function groupJobs(items: PublicJob[]): PublicJob[] {
  const rows = new Map<string, PublicJob>();
  for (const item of items) {
    const key = jobKey(item.source, item.value);
    const row = rows.get(key);
    if (!row) {
      rows.set(key, { source: item.source, value: item.value.trim(), cvs: [...item.cvs] });
      continue;
    }
    for (const cv of item.cvs) if (!row.cvs.some((c) => c.id === cv.id)) row.cvs.push(cv);
  }
  return [...rows.values()];
}

/** The jobs a visitor has in this browser: one per record, by its URL or else its job description. */
export function publicJobsFromApps(apps: AppRecord[]): PublicJob[] {
  return apps.flatMap((app) => {
    const url = app.url.trim();
    const jd = app.session.jdRaw?.trim() ?? "";
    if (!url && !jd) return [];
    const cvs = listCvs(app.session).map((cv) => ({ id: cv.id, name: cv.name }));
    return [{ source: url ? "url" : "jd", value: url || jd, cvs }];
  });
}
