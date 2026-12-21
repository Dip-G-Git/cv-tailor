import { APP_NAME } from "@/lib/brand";
import { FAQ, FEATURES, PRICING, STEPS, TESTIMONIALS } from "./content";
import { ProductWalkthrough } from "./ProductWalkthrough";
import { Reveal } from "./Reveal";

type Props = { signInAction: () => Promise<void> };

const SECTION = "mx-auto max-w-6xl px-6 py-20 sm:py-24";

/** Marketing landing page. Log in and sign up share one Google button, which creates the account the first time. */
export function LandingPage({ signInAction }: Props) {
  return (
    <main className="min-h-screen overflow-x-hidden bg-white text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-100 bg-white/85 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4" aria-label="Main">
          <a href="#top" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-600 text-sm font-bold text-white">CV</span>
            <span className="text-lg font-semibold tracking-tight">{APP_NAME}</span>
          </a>
          <div className="hidden items-center gap-7 text-sm text-slate-600 md:flex">
            <a href="#how-it-works" className="hover:text-slate-900">How it works</a>
            <a href="#features" className="hover:text-slate-900">Features</a>
            <a href="#pricing" className="hover:text-slate-900">Pricing</a>
            <a href="#faq" className="hover:text-slate-900">FAQ</a>
          </div>
          <a href="#start" className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-green-700">
            Log in
          </a>
        </nav>
      </header>

      {/* Hero */}
      <section id="top" className="relative isolate">
        <div className="landing-blob pointer-events-none absolute -left-24 top-10 -z-10 h-72 w-72 rounded-full bg-green-200/60 blur-3xl" aria-hidden />
        <div className="landing-blob-slow pointer-events-none absolute -right-20 top-40 -z-10 h-80 w-80 rounded-full bg-emerald-100 blur-3xl" aria-hidden />
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-6 pb-20 pt-14 lg:grid-cols-[1.15fr_1fr] lg:pt-20">
          <div>
            <p className="landing-rise inline-flex items-center gap-2 rounded-full border border-green-200 bg-green-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-green-800">
              <span className="h-1.5 w-1.5 rounded-full bg-green-600" /> Tailored CVs in minutes
            </p>
            <h1 className="landing-rise mt-5 text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl" style={{ animationDelay: "80ms" }}>
              A CV that fits <span className="bg-gradient-to-r from-green-600 to-emerald-500 bg-clip-text text-transparent">every job</span> you apply for.
            </h1>
            <p className="landing-rise mt-6 max-w-xl text-lg leading-relaxed text-slate-600" style={{ animationDelay: "160ms" }}>
              Upload your CV, paste the job description and get a version that matches its keywords, passes the checklist and stays within two pages.
            </p>
            <div className="landing-rise mt-8 flex flex-wrap items-center gap-4" style={{ animationDelay: "240ms" }}>
              <a href="#start" className="rounded-full bg-green-600 px-7 py-3.5 text-base font-semibold text-white shadow-[0_8px_24px_rgba(22,163,74,.35)] transition-transform hover:-translate-y-0.5 hover:bg-green-700">
                Sign up free with Google
              </a>
              <a href="#how-it-works" className="rounded-full px-5 py-3.5 text-base font-semibold text-slate-700 hover:text-slate-950">
                See how it works &rarr;
              </a>
            </div>
            <p className="landing-rise mt-5 text-sm text-slate-500" style={{ animationDelay: "320ms" }}>
              Your CVs stay private to you. Two pages at most.
            </p>
          </div>

          <div id="start" className="landing-rise scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-8 shadow-[0_12px_40px_rgba(0,0,0,.08)]" style={{ animationDelay: "200ms" }}>
            <h2 className="text-2xl font-semibold tracking-tight">Log in or sign up</h2>
            <p className="mt-2 text-sm text-slate-600">New here? Continuing with Google creates your account.</p>
            <form className="mt-6" action={signInAction}>
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-3 rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition-colors hover:border-slate-900"
              >
                <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
                  <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
                  <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                  <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 36 26.7 37 24 37c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                  <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
                </svg>
                Continue with Google
              </button>
            </form>
            <p className="mt-6 text-xs text-slate-500">By continuing you agree to use {APP_NAME} for your own applications.</p>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-20 border-t border-slate-100 bg-slate-50/60">
        <div className={SECTION}>
          <Reveal>
            <p className="text-sm font-semibold uppercase tracking-wider text-green-700">How it works</p>
            <h2 className="mt-3 max-w-2xl text-4xl font-semibold tracking-tight">Four steps from your CV to a tailored application.</h2>
          </Reveal>
          <ol className="mt-14 grid gap-6 md:grid-cols-4">
            {STEPS.map((s, i) => (
              <Reveal key={s.title} delay={i * 110}>
                <li className="h-full rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,.04)] transition-transform hover:-translate-y-1">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-green-600 text-sm font-bold text-white">{i + 1}</span>
                  <h3 className="mt-5 text-lg font-semibold">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.body}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* Product walkthrough */}
      <section id="demo" className="scroll-mt-20">
        <div className={SECTION}>
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold uppercase tracking-wider text-green-700">See it in action</p>
              <h2 className="mt-3 text-4xl font-semibold tracking-tight">From upload to download in one short walkthrough.</h2>
            </div>
          </Reveal>
          <Reveal delay={120} className="mt-14">
            <ProductWalkthrough />
          </Reveal>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-20 border-t border-slate-100 bg-slate-50/60">
        <div className={SECTION}>
          <Reveal>
            <p className="text-sm font-semibold uppercase tracking-wider text-green-700">Features</p>
            <h2 className="mt-3 max-w-2xl text-4xl font-semibold tracking-tight">Everything you need to tailor a CV, nothing you do not.</h2>
          </Reveal>
          <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <Reveal key={f.title} delay={(i % 3) * 100}>
                <li className="h-full rounded-3xl border border-slate-200 bg-white p-6 transition-shadow hover:shadow-[0_10px_30px_rgba(0,0,0,.07)]">
                  <span className="mb-4 block h-2 w-8 rounded-full bg-green-500" aria-hidden />
                  <h3 className="font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.body}</p>
                </li>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* Testimonials (placeholders) */}
      <section id="testimonials" className="scroll-mt-20">
        <div className={SECTION}>
          <Reveal>
            <p className="text-sm font-semibold uppercase tracking-wider text-green-700">Testimonials</p>
            <h2 className="mt-3 text-4xl font-semibold tracking-tight">What job seekers say.</h2>
            <p className="mt-3 inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
              Placeholder quotes. Not from real users. Replace before launch.
            </p>
          </Reveal>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t, i) => (
              <Reveal key={t.name} delay={i * 110}>
                <figure className="h-full rounded-3xl border border-dashed border-slate-300 bg-white p-7">
                  <blockquote className="text-slate-700">&ldquo;{t.quote}&rdquo;</blockquote>
                  <figcaption className="mt-6 text-sm">
                    <span className="block font-semibold text-slate-900">{t.name}</span>
                    <span className="text-slate-500">{t.role}</span>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="scroll-mt-20 border-t border-slate-100 bg-slate-50/60">
        <div className={SECTION}>
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold uppercase tracking-wider text-green-700">Pricing</p>
              <h2 className="mt-3 text-4xl font-semibold tracking-tight">Pick the length of your job search.</h2>
            </div>
          </Reveal>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {PRICING.map((p, i) => (
              <Reveal key={p.name} delay={i * 110}>
                <div
                  className={`relative h-full rounded-3xl border p-8 ${
                    p.highlight ? "border-green-500 bg-white shadow-[0_16px_50px_rgba(22,163,74,.18)]" : "border-slate-200 bg-white"
                  }`}
                >
                  {p.highlight && (
                    <span className="absolute -top-3 left-8 rounded-full bg-green-600 px-3 py-1 text-xs font-semibold text-white">Most popular</span>
                  )}
                  <h3 className="text-lg font-semibold">{p.name}</h3>
                  <p className="mt-4 flex items-baseline gap-2">
                    <span className="text-5xl font-semibold tracking-tight">{p.price}</span>
                    <span className="text-sm text-slate-500">{p.period}</span>
                  </p>
                  <p className="mt-4 text-sm text-slate-600">{p.note}</p>
                  <a
                    href="#start"
                    className={`mt-8 block rounded-full px-5 py-3 text-center text-sm font-semibold transition-colors ${
                      p.highlight ? "bg-green-600 text-white hover:bg-green-700" : "border border-slate-300 text-slate-900 hover:border-slate-900"
                    }`}
                  >
                    Get started
                  </a>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20">
        <div className="mx-auto max-w-3xl px-6 py-20 sm:py-24">
          <Reveal>
            <p className="text-center text-sm font-semibold uppercase tracking-wider text-green-700">FAQ</p>
            <h2 className="mt-3 text-center text-4xl font-semibold tracking-tight">Questions, answered.</h2>
          </Reveal>
          <div className="mt-12 divide-y divide-slate-200 rounded-3xl border border-slate-200 bg-white">
            {FAQ.map((item) => (
              <details key={item.q} className="group p-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                  {item.q}
                  <span className="text-green-600 transition-transform group-open:rotate-45" aria-hidden>+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="px-6 pb-24">
        <Reveal>
          <div className="landing-gradient mx-auto max-w-6xl overflow-hidden rounded-[2rem] px-8 py-16 text-center text-white sm:px-16">
            <h2 className="text-4xl font-semibold tracking-tight">Your next application deserves a CV built for it.</h2>
            <p className="mx-auto mt-4 max-w-xl text-green-50">Sign up with Google and tailor your first CV in minutes.</p>
            <a href="#start" className="mt-8 inline-block rounded-full bg-white px-8 py-3.5 text-base font-semibold text-green-800 transition-transform hover:-translate-y-0.5">
              Sign up free with Google
            </a>
          </div>
        </Reveal>
      </section>

      <footer className="border-t border-slate-100 px-6 py-8 text-center text-xs text-slate-500">
        &copy; {new Date().getFullYear()} {APP_NAME}. Testimonials and video are placeholders until launch.
      </footer>
    </main>
  );
}
