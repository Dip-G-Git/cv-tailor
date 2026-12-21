import type { ProfileDetails } from "@/components/Account";

export async function fetchProfileDetails(): Promise<ProfileDetails | null> {
  const res = await fetch("/api/profile");
  if (!res.ok) throw new Error(res.status === 401 ? "Please sign in again." : "Could not load your profile.");
  return ((await res.json()) as { details: ProfileDetails | null }).details;
}

export async function saveProfileDetails(details: ProfileDetails): Promise<void> {
  const res = await fetch("/api/profile", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(details),
  });
  if (!res.ok) throw new Error(`Could not save your profile (${res.status}).`);
}
