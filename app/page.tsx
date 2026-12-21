import { Suspense } from "react";
import { connection } from "next/server";
import { auth, signIn, signOut } from "@/auth";
import { CvTailorApp } from "@/components/CvTailorApp";
import { LandingPage } from "@/components/landing/LandingPage";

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

async function signInAction() {
  "use server";
  await signIn("google");
}

async function HomeContent() {
  // Opt this part into request-time rendering before anything runs, so no random IDs
  // (crypto.randomUUID / getRandomValues) are generated during prerendering.
  await connection();
  const session = await auth();

  if (!session?.user) {
    return <LandingPage signInAction={signInAction} />;
  }

  return (
    <CvTailorApp
      user={{ name: session.user.name ?? null, email: session.user.email ?? null, image: session.user.image ?? null }}
      signOutAction={signOutAction}
    />
  );
}
