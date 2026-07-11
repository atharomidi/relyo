import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { getProfile } from "@/features/profile/actions";
import { SettingsClient } from "@/features/profile/components/settings-client";

export default async function SettingsPage() {
  const result = await getProfile();

  if ("error" in result) {
    return (
      <>
        <PageHeader title="Settings" description="Manage your profile, reminders, privacy, and account data." />
        <EmptyState title="Unable to load settings" description={result.error} />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Settings" description="Manage your profile, reminders, privacy, and account data." />
      <SettingsClient profile={result.data ?? null} />
    </>
  );
}
