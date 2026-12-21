import { APP_NAME } from "@/lib/brand";
import { ActionTable } from "./ActionTable";
import { Dialog } from "./Dialog";
import { FAQ, PRICING, TESTIMONIALS } from "./content";
import { ProductWalkthrough } from "./ProductWalkthrough";

type Props = { signInAction: () => Promise<void> };

/**
 * The public page. One screen: Google log in at the top right, the action table in the centre,
 * and a product showcase below it. Pricing, testimonials and FAQ open in dialogs so nothing needs a scroll.
 */
export function LandingPage({ signInAction }: Props) {
  return (
    <main className="relative flex h-dvh flex-col overflow-hidden bg-white text-slate-900">
      <div aria-hidden className="landing-blob pointer-events-none absolute -left-24 top-16 h-72 w-72 rounded-full bg-green-200/50 blur-3xl" />
      <div aria-hidden className="landing-blob-slow pointer-events-none absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-emerald-100 blur-3xl" />

      <header className="relative z-10 flex shrink-0 items-center justify-between px-5 py-3 sm:px-8">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-600 text-sm font-bold text-white">CV</span>
          <span className="text-lg font-semibold tracking-tight">{APP_NAME}</span>
        </div>
        <form action={signInAction}>
          <button
            type="submit"
            className="flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-green-700"
          >
            Log in with Google
          </button>
        </form>
      </header>

      <div className="relative z-10 mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col justify-center gap-5 overflow-y-auto px-4 pb-3 sm:px-6">
        <div className="landing-rise text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-green-700">Tailored CVs in minutes</p>
          <h1 className="mt-2 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
            A CV that fits <span className="bg-gradient-to-r from-green-600 to-emerald-500 bg-clip-text text-transparent">every job</span> you apply for.
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
            Upload your CV, add the job, and get a version that matches its keywords and stays within two pages.
          </p>
        </div>

        <div className="landing-rise" style={{ animationDelay: "120ms" }}>
          <ActionTable signInAction={signInAction} />
        </div>

        {/* Showcase: hidden on very short screens so the page still fits. */}
        <div className="landing-rise flex min-h-0 flex-1 gap-4 max-[699px]:hidden" style={{ animationDelay: "200ms" }}>
          <div className="min-h-[120px] min-w-0 flex-1 overflow-hidden rounded-3xl border border-slate-200 bg-slate-50">
            <ProductWalkthrough compact />
          </div>
          <div className="flex w-44 shrink-0 flex-col justify-center gap-2">
            <Dialog label="Watch the product tour" title="Product tour" wide>
              <ProductWalkthrough />
            </Dialog>
            <Dialog label="Pricing" title="Pricing" wide>
              <div className="grid gap-4 sm:grid-cols-3">
                {PRICING.map((p) => (
                  <div key={p.name} className={`rounded-2xl border p-5 ${p.highlight ? "border-green-500 shadow-[0_10px_30px_rgba(22,163,74,.15)]" : "border-slate-200"}`}>
                    <h3 className="font-semibold">{p.name}</h3>
                    <p className="mt-2 text-3xl font-semibold tracking-tight">
                      {p.price} <span className="text-sm font-normal text-slate-500">{p.period}</span>
                    </p>
                    <p className="mt-2 text-sm text-slate-600">{p.note}</p>
                  </div>
                ))}
              </div>
            </Dialog>
            <Dialog label="Testimonials" title="What job seekers say">
              <p className="mb-4 inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                Placeholder quotes. Not from real users. Replace before launch.
              </p>
              <div className="grid gap-4">
                {TESTIMONIALS.map((t) => (
                  <figure key={t.name} className="rounded-2xl border border-dashed border-slate-300 p-5">
                    <blockquote className="text-sm text-slate-700">&ldquo;{t.quote}&rdquo;</blockquote>
                    <figcaption className="mt-3 text-xs text-slate-500">
                      <span className="font-semibold text-slate-900">{t.name}</span> · {t.role}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </Dialog>
            <Dialog label="FAQ" title="Questions, answered">
              <div className="divide-y divide-slate-200">
                {FAQ.map((item) => (
                  <details key={item.q} className="group py-4">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                      {item.q}
                      <span className="text-green-600 transition-transform group-open:rotate-45" aria-hidden>+</span>
                    </summary>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.a}</p>
                  </details>
                ))}
              </div>
            </Dialog>
          </div>
        </div>
      </div>

      <footer className="relative z-10 shrink-0 px-6 pb-3 text-center text-[11px] text-slate-500">
        &copy; {new Date().getFullYear()} {APP_NAME}. Testimonials and video are placeholders until launch.
      </footer>
    </main>
  );
}
