import { Suspense } from "react";
import { connection } from "next/server";
import { auth, signIn, signOut } from "@/auth";
import { CvTailorApp } from "@/components/CvTailorApp";

/**
 * The CV workspace. Signed in, it works on the account. Without an account, a visitor can still create
 * and edit CVs in this browser; Download asks them to log in, and then their work moves to the account.
 */
export default function WorkPage() {
  return (
    <Suspense fallback={<main className="flex min-h-screen items-center justify-center p-6 text-sm text-slate-500">Loading…</main>}>
      <WorkContent />
    </Suspense>
  );
}

async function signOutAction() {
  "use server";
  await signOut();
}

async function signInAction() {
  "use server";
  await signIn("google", { redirectTo: "/work" });
}

async function WorkContent() {
  // Request-time only: the session and the browser's own state decide what is shown.
  await connection();
  const session = await auth();

  if (session?.user) {
    return (
      <CvTailorApp
        user={{ name: session.user.name ?? null, email: session.user.email ?? null, image: session.user.image ?? null }}
        signOutAction={signOutAction}
      />
    );
  }
  return <CvTailorApp user={null} anonymous signInAction={signInAction} />;
}
