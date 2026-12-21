import { PROMO_VIDEO_URL } from "./content";

const FRAMES = [
  { label: "1. Upload your CV", body: "Your CV is read and turned into editable details." },
  { label: "2. Paste the job", body: "The keywords and requirements are picked out for you." },
  { label: "3. See your score", body: "A JD match score and a checklist of fixes." },
  { label: "4. Download", body: "Word or PDF, two pages at most." },
];

/**
 * Product walkthrough. Shows a real video when PROMO_VIDEO_URL is set, otherwise an animated
 * CSS mock of the app that loops through the four steps. Pure CSS, so it stays light.
 */
export function ProductWalkthrough({ compact = false }: { compact?: boolean }) {
  if (PROMO_VIDEO_URL) {
    const isFile = /\.(mp4|webm)(\?|$)/i.test(PROMO_VIDEO_URL);
    return (
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-black shadow-[0_20px_60px_rgba(0,0,0,.12)]">
        {isFile ? (
          <video className="aspect-video w-full" src={PROMO_VIDEO_URL} controls preload="metadata" />
        ) : (
          <iframe className="aspect-video w-full" src={PROMO_VIDEO_URL} title="CV Tailor product walkthrough" allow="fullscreen" loading="lazy" />
        )}
      </div>
    );
  }

  return (
    <figure className={compact ? "h-full w-full" : "mx-auto max-w-4xl"}>
      <div className={`relative overflow-hidden rounded-3xl border border-slate-200 bg-slate-50 shadow-[0_20px_60px_rgba(0,0,0,.12)] ${compact ? "h-full" : "aspect-[16/10]"}`} role="img" aria-label="Animated walkthrough: upload a CV, paste a job, see the score, download the CV">
        <div className="absolute inset-x-0 top-0 flex items-center gap-1.5 border-b border-slate-200 bg-white px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
        </div>
        {FRAMES.map((f, i) => (
          <div key={f.label} className={`cv-frame absolute inset-x-0 bottom-0 top-10 ${compact ? "p-4" : "p-6 sm:p-10"}`} style={{ animationDelay: `${-i * 3}s` }}>
            <p className="text-xs font-semibold uppercase tracking-wider text-green-700">{f.label}</p>
            {!compact && <p className="mt-1 text-sm text-slate-600">{f.body}</p>}
            {i === 0 && (
              <div className="mt-6 flex items-center gap-4 rounded-2xl border border-dashed border-green-400 bg-white p-5">
                <span className="flex h-12 w-10 items-center justify-center rounded-md bg-green-600 text-xs font-bold text-white">PDF</span>
                <div className="flex-1">
                  <div className="h-2.5 w-1/2 rounded bg-slate-200" />
                  <div className="cv-bar mt-3 h-2 rounded bg-green-500" />
                </div>
              </div>
            )}
            {i === 1 && (
              <div className="mt-6 space-y-2 rounded-2xl border border-slate-200 bg-white p-5">
                <div className="h-2.5 w-11/12 rounded bg-slate-200" />
                <div className="h-2.5 w-4/5 rounded bg-slate-200" />
                <div className="flex gap-2 pt-2">
                  {["Python", "APIs", "Teamwork"].map((k) => (
                    <span key={k} className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-800">{k}</span>
                  ))}
                </div>
              </div>
            )}
            {i === 2 && (
              <div className="mt-6 flex items-center gap-6 rounded-2xl border border-slate-200 bg-white p-5">
                <div className="cv-ring flex h-24 w-24 shrink-0 items-center justify-center rounded-full text-xl font-bold text-green-700">
                  <span className="rounded-full bg-white px-1">87%</span>
                </div>
                <div className="flex-1 space-y-3">
                  <div className="h-2.5 w-3/4 rounded bg-slate-200" />
                  <div className="h-2.5 w-1/2 rounded bg-slate-200" />
                </div>
              </div>
            )}
            {i === 3 && (
              <div className="mt-6 flex gap-3">
                <span className="rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white">Download Word</span>
                <span className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900">Download PDF</span>
              </div>
            )}
          </div>
        ))}
      </div>
      {!compact && (
        <figcaption className="mt-4 text-center text-sm text-slate-500">
          Animated preview. Replace with a real demo video by setting PROMO_VIDEO_URL.
        </figcaption>
      )}
    </figure>
  );
}
