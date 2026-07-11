import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import { OnboardingForm } from "./onboarding-form";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, onboarding_completed")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.onboarding_completed) {
    redirect("/dashboard");
  }

  return (
    <main className="relative min-h-screen overflow-hidden px-6 py-10 sm:px-8">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_18%_12%,rgba(44,74,110,0.14),transparent_30rem),radial-gradient(ellipse_at_88%_10%,rgba(90,106,124,0.08),transparent_24rem),linear-gradient(160deg,rgba(243,245,248,1),rgba(232,237,243,0.78))]" />
      <div className="absolute inset-0 -z-10 opacity-45 [background-image:radial-gradient(rgba(44,74,110,0.14)_1px,transparent_1px)] [background-size:18px_18px]" />

      <div className="mx-auto flex max-w-5xl flex-col gap-10">
        <header className="flex items-center justify-between">
          <p className="font-display text-2xl font-semibold tracking-tight">
            Relyo
          </p>
          <p className="hidden text-sm font-medium text-muted-foreground sm:block">
            Set up your first measurable commitment
          </p>
        </header>

        <OnboardingForm displayName={profile?.display_name ?? ""} />
      </div>
    </main>
  );
}
