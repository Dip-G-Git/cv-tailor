import { Suspense } from "react";
import { connection } from "next/server";
import { auth, signIn, signOut } from "@/auth";
import { CvTailorApp } from "@/components/CvTailorApp";

export default function Home() {
  // The signed-in view depends on the request (cookies, session), so it streams in
  // behind a Suspense boundary. The static shell still prerenders.
  return (
    <Suspense fallback={<main className="flex min-h-screen items-center justify-center p-6 text-sm text-slate-500">Loading…</main>}>
      <HomeContent />
    </Suspense>
  );
}

async function signOutAction() {
  "use server";
  await signOut();
}

async function HomeContent() {
  // Opt this part into request-time rendering before anything runs, so no random IDs
  // (crypto.randomUUID / getRandomValues) are generated during prerendering.
  await connection();
  const session = await auth();

  if (!session?.user) {
    return <SignInPage />;
  }

  return (
    <CvTailorApp
      user={{ name: session.user.name ?? null, email: session.user.email ?? null, image: session.user.image ?? null }}
      signOutAction={signOutAction}
    />
  );
}

const FEATURES = [
  {
    title: "Start from the CV you have",
    body: "Upload a PDF, Word or text CV. We turn it into editable details in seconds.",
  },
  {
    title: "Match the job description",
    body: "Paste a job post or its link. See your keyword match and a checklist before you apply.",
  },
  {
    title: "Edit in plain English",
    body: "Ask for changes in a prompt box. Your CV, score and checklist update straight away.",
  },
  {
    title: "Download Word or PDF",
    body: "Two pages at most, and your facts stay exactly as they are in your profile.",
  },
];

/** Log in and sign up share one screen: Google creates the account the first time. */
function SignInPage() {
  return (
    <main className="min-h-screen bg-white text-slate-900">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-600 text-sm font-bold text-white">CV</span>
          <span className="text-lg font-semibold tracking-tight">CV Tailor</span>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-20 pt-8 lg:grid-cols-[1.2fr_1fr] lg:pt-16">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-green-700">Tailored CVs in minutes</p>
          <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            A CV that fits <span className="text-green-600">every job</span> you apply for.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-slate-600">
            Upload your CV, paste the job description and get a version that matches its keywords, passes the checklist and stays within two pages.
          </p>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2">
            {FEATURES.map((f) => (
              <li key={f.title} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,.05)]">
                <span className="mb-3 block h-2 w-8 rounded-full bg-green-500" aria-hidden />
                <h2 className="font-semibold text-slate-900">{f.title}</h2>
                <p className="mt-1 text-sm text-slate-600">{f.body}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-[0_8px_30px_rgba(0,0,0,.08)]">
          <h2 className="text-2xl font-semibold tracking-tight">Log in or sign up</h2>
          <p className="mt-2 text-sm text-slate-600">New here? Continuing with Google creates your account. Your CVs stay private to you.</p>
          <form
            className="mt-6"
            action={async () => {
              "use server";
              await signIn("google");
            }}
          >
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
          <p className="mt-6 text-xs text-slate-500">By continuing you agree to use CV Tailor for your own applications.</p>
        </div>
      </section>
    </main>
  );
}
