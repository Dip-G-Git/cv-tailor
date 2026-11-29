import { auth, signIn, signOut } from "@/auth";
import { CvTailorApp } from "@/components/CvTailorApp";

export default async function Home() {
  const session = await auth();

  if (!session?.user) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-2xl font-bold">CV Tailor</h1>
        <p className="max-w-sm text-sm text-slate-600">Sign in to save your applications and tailored CVs.</p>
        <form
          action={async () => {
            "use server";
            await signIn("google");
          }}
        >
          <button type="submit" className="rounded-full bg-slate-900 px-5 py-2 text-sm font-medium text-white">
            Sign in with Google
          </button>
        </form>
      </main>
    );
  }

  return (
    <>
      <form
        className="flex items-center justify-end gap-2 bg-slate-50 px-4 py-1 text-xs text-slate-600"
        action={async () => {
          "use server";
          await signOut();
        }}
      >
        <span>{session.user.email}</span>
        <button type="submit" className="underline">
          Sign out
        </button>
      </form>
      <CvTailorApp />
    </>
  );
}
