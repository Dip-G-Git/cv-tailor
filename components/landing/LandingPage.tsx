import { APP_NAME } from "@/lib/brand";
import { Dialog } from "./Dialog";
import { FAQ, PRICING, TESTIMONIALS } from "./content";
import { ProductWalkthrough } from "./ProductWalkthrough";
import { PublicTool } from "./PublicTool";
import { VideoSlot } from "./VideoSlot";

type Props = { signInAction: () => Promise<void> };

/**
 * The public page, one screen with no scrolling. Navigation and Login sit in the header. The input card
 * and job list are in the centre, and the product video and a testimonial sit below them.
 */
export function LandingPage({ signInAction }: Props) {
  const testimonial = TESTIMONIALS[0];
  return (
    <main className="relative flex h-dvh flex-col overflow-hidden bg-white text-slate-900">
      <div aria-hidden className="landing-blob pointer-events-none absolute -left-24 top-16 h-72 w-72 rounded-full bg-blue-200/50 blur-3xl" />
      <div aria-hidden className="landing-blob-slow pointer-events-none absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-sky-100 blur-3xl" />

      <header className="relative z-10 flex h-[72px] shrink-0 items-center justify-between gap-6 border-b border-slate-100 px-6 sm:px-12">
        <div className="flex shrink-0 items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-sm font-bold text-white">CV</span>
          <span className="text-lg font-semibold tracking-tight">{APP_NAME}</span>
        </div>
        <nav aria-label="Main" className="hidden items-center gap-7 md:flex">
          <Dialog label="Product tour" title="Product tour" wide variant="link">
            <ProductWalkthrough />
          </Dialog>
          <Dialog label="Pricing" title="Pricing" wide variant="link">
            <div className="grid gap-4 sm:grid-cols-3">
              {PRICING.map((p) => (
                <div key={p.name} className={`rounded-2xl border p-5 ${p.highlight ? "border-blue-500 shadow-[0_10px_30px_rgba(37,99,235,.15)]" : "border-slate-200"}`}>
                  <h3 className="font-semibold">{p.name}</h3>
                  <p className="mt-2 text-3xl font-semibold tracking-tight">
                    {p.price} <span className="text-sm font-normal text-slate-500">{p.period}</span>
                  </p>
                  <p className="mt-2 text-sm text-slate-600">{p.note}</p>
                </div>
              ))}
            </div>
          </Dialog>
          <Dialog label="Testimonials" title="What job seekers say" variant="link">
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
          <Dialog label="FAQ" title="Questions, answered" variant="link">
            <div className="divide-y divide-slate-200">
              {FAQ.map((item) => (
                <details key={item.q} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                    {item.q}
                    <span className="text-blue-600 transition-transform group-open:rotate-45" aria-hidden>+</span>
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.a}</p>
                </details>
              ))}
            </div>
          </Dialog>
        </nav>
        <form action={signInAction} className="shrink-0">
          <button type="submit" className="rounded-full bg-slate-900 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700">
            Login
          </button>
        </form>
      </header>

      <div className="relative z-10 mx-auto flex min-h-0 w-full max-w-[960px] flex-1 flex-col gap-5 px-4 pb-2 pt-7 sm:px-0">
        <div className="landing-rise shrink-0 text-center">
          <p className="text-sm font-semibold text-blue-700">Tailor your CV to any job in minutes</p>
          <h1 className="mt-1.5 text-3xl font-bold leading-tight tracking-tight sm:text-[34px]">Match every job you apply for</h1>
        </div>

        <div className="landing-rise shrink-0" style={{ animationDelay: "100ms" }}>
          <PublicTool signInAction={signInAction} />
        </div>

        {/* Showcase: the product video and a testimonial. Hidden on very short screens so the page still fits. */}
        <div className="landing-rise flex min-h-[150px] flex-1 gap-4 max-[699px]:hidden" style={{ animationDelay: "200ms" }}>
          <div className="min-h-0 min-w-0 flex-[1.6]">
            <VideoSlot />
          </div>
          <figure className="flex min-w-0 flex-1 flex-col justify-between rounded-3xl border border-dashed border-slate-400 bg-slate-50 p-6">
            <div>
              <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">Placeholder testimonial</span>
              <blockquote className="mt-4 text-base leading-relaxed text-slate-700">&ldquo;{testimonial.quote}&rdquo;</blockquote>
            </div>
            <figcaption className="text-sm text-slate-500">
              <span className="font-semibold text-slate-900">{testimonial.name}</span> · {testimonial.role}
            </figcaption>
          </figure>
        </div>
      </div>

      <footer className="relative z-10 flex h-9 shrink-0 items-center justify-center text-[11px] text-slate-500">
        &copy; {new Date().getFullYear()} {APP_NAME}. Testimonials and video are placeholders until launch.
      </footer>
    </main>
  );
}
