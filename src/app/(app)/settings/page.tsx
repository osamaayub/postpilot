import type { Metadata } from "next";
import { ProfileForm } from "@/features/auth/components/profile-form";
import { logoutEverywhere } from "@/features/auth/actions";
import { getCurrentUser } from "@/features/auth/server/current-user";

export const metadata: Metadata = { title: "Profile" };

export default async function SettingsPage() {
  const user = await getCurrentUser();
  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Profile</h1>
        <p className="mt-2 text-muted">How you appear in previews, and the defaults PostPilot starts with.</p>
      </div>
      <ProfileForm profile={{ name: user.name, email: user.email, headline: user.headline, defaultTone: user.defaultTone, defaultLength: user.defaultLength }} />
      <section className="card mt-6 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h2 className="font-semibold">Sessions</h2>
          <p className="mt-1 text-sm text-muted">Lost a phone or used a shared computer? This signs you out everywhere, including this browser.</p>
        </div>
        <form action={logoutEverywhere}><button className="btn btn-ghost">Log out of every device</button></form>
      </section>
    </>
  );
}
