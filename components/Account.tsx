"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Card, Field, Input } from "./ui";

export type AccountUser = { name: string | null; email: string | null; image: string | null };

/** Candidate details the user edits on the profile page (kept in this browser). */
export type ProfileDetails = { displayName: string; phone: string; location: string; linkedin: string };

const PROFILE_KEY = "cv-tailor-account-v1";

/** Empty profile details; the name defaults to the Google account name. */
export function defaultProfileDetails(user: AccountUser): ProfileDetails {
  return { displayName: user.name ?? "", phone: "", location: "", linkedin: "" };
}

/** Details saved in this browser by the earlier version. They are moved to the account once. */
export function readLocalProfileDetails(): ProfileDetails | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return null;
    return { displayName: "", phone: "", location: "", linkedin: "", ...JSON.parse(raw) };
  } catch {
    return null;
  }
}

export function clearLocalProfileDetails(): void {
  localStorage.removeItem(PROFILE_KEY);
}

function initials(user: AccountUser): string {
  const source = user.name || user.email || "?";
  return source
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

export function Avatar({ user, size = 36 }: { user: AccountUser; size?: number }) {
  const style = { width: size, height: size };
  if (user.image) {
    // Google profile photos are served from a host that next/image is not configured for.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={user.image} alt="" referrerPolicy="no-referrer" style={style} className="rounded-full object-cover" />;
  }
  return (
    <span
      style={style}
      className="flex items-center justify-center rounded-full bg-green-600 text-xs font-semibold text-white"
      aria-hidden
    >
      {initials(user)}
    </span>
  );
}

/** Avatar button in the top-right corner: opens a small menu with Profile and Sign out. */
export function AccountMenu({
  user,
  onProfile,
  onSignOut,
}: {
  user: AccountUser;
  onProfile: () => void;
  onSignOut: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Account menu"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-full border border-slate-300 py-1 pl-3 pr-1 hover:shadow-md"
      >
        <span className="text-slate-500" aria-hidden>
          ☰
        </span>
        <Avatar user={user} />
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white py-2 shadow-xl">
          <div className="border-b border-slate-100 px-4 pb-3 pt-1">
            <p className="truncate text-sm font-semibold text-slate-900">{user.name || "Your account"}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
          <button
            type="button"
            className="block w-full px-4 py-2.5 text-left text-sm text-slate-800 hover:bg-slate-50"
            onClick={() => {
              setOpen(false);
              onProfile();
            }}
          >
            Profile
          </button>
          <form
            action={async () => {
              await onSignOut();
            }}
          >
            <button type="submit" className="block w-full px-4 py-2.5 text-left text-sm text-slate-800 hover:bg-slate-50">
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

const FIELDS: { key: keyof ProfileDetails; label: string; placeholder: string }[] = [
  { key: "displayName", label: "Full name", placeholder: "e.g. Asha Rao" },
  { key: "phone", label: "Phone", placeholder: "+91 98xxxxxxx" },
  { key: "location", label: "Location", placeholder: "City, Country" },
  { key: "linkedin", label: "LinkedIn", placeholder: "https://linkedin.com/in/…" },
];

export function ProfilePage({
  user,
  details,
  onSave,
  onBack,
  onClearAll,
  fullWidth,
  onFullWidthChange,
}: {
  user: AccountUser;
  details: ProfileDetails;
  onSave: (d: ProfileDetails) => void;
  onBack: () => void;
  onClearAll: () => void;
  fullWidth: boolean;
  onFullWidthChange: (fullWidth: boolean) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(details);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-semibold tracking-tight text-slate-900">Profile</h2>
        <Button variant="secondary" onClick={onBack}>
          Back to my CVs
        </Button>
      </div>

      <Card>
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          <Avatar user={user} size={72} />
          <div className="flex-1">
            <p className="text-lg font-semibold text-slate-900">{details.displayName || user.name || "Your name"}</p>
            <p className="text-sm text-slate-500">{user.email}</p>
          </div>
          {!editing && (
            <Button
              variant="secondary"
              onClick={() => {
                setDraft(details);
                setEditing(true);
              }}
            >
              Edit profile details
            </Button>
          )}
        </div>
      </Card>

      <Card title="Profile details">
        {editing ? (
          <form
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              onSave(draft);
              setEditing(false);
            }}
          >
            {FIELDS.map((f) => (
              <Field key={f.key} label={f.label}>
                <Input
                  value={draft[f.key]}
                  placeholder={f.placeholder}
                  onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                />
              </Field>
            ))}
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button type="submit">Save</Button>
            </div>
          </form>
        ) : (
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {FIELDS.map((f) => (
              <div key={f.key}>
                <dt className="text-xs font-medium text-slate-500">{f.label}</dt>
                <dd className="text-sm text-slate-900">{details[f.key] || <span className="text-slate-400">Not set</span>}</dd>
              </div>
            ))}
          </dl>
        )}
        <p className="mt-4 text-xs text-slate-400">
          Saved to your account, so they follow you to other devices. Each CV keeps its own profile for the job it is written for.
        </p>
      </Card>

      <Card title="Screen width">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-600">
            Pages use the full width of the window by default, which leaves more room for the CV. Choose a centred layout if you prefer a narrower column.
          </p>
          <div className="flex shrink-0 gap-2">
            <Button variant={fullWidth ? "primary" : "secondary"} onClick={() => onFullWidthChange(true)}>
              Full width
            </Button>
            <Button variant={fullWidth ? "secondary" : "primary"} onClick={() => onFullWidthChange(false)}>
              Centred
            </Button>
          </div>
        </div>
      </Card>

      <Card title="Your data">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-600">Delete every application, profile and generated CV saved for this account.</p>
          <Button variant="danger" onClick={onClearAll}>
            Clear my data
          </Button>
        </div>
      </Card>
    </div>
  );
}

/** Full-screen loader shown while the app is busy, so the user cannot act on a half-updated CV. */
export function FullScreenLoader({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-white/85 backdrop-blur-sm"
    >
      <span className="h-12 w-12 animate-spin rounded-full border-4 border-green-100 border-t-green-600" />
      <p className="text-base font-medium text-slate-800">{text}</p>
    </div>
  );
}
