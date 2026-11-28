import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SettingsView } from "@/components/settings";
import { SETTINGS_TABS, type SettingsTab } from "@/lib/settings-tabs";

export const metadata: Metadata = { title: "Settings" };

export function generateStaticParams() {
  return SETTINGS_TABS.map((t) => ({ tab: t.id }));
}

export default async function Page({ params }: PageProps<"/settings/[tab]">) {
  const { tab } = await params;
  if (!SETTINGS_TABS.some((t) => t.id === tab)) notFound();
  return <SettingsView tab={tab as SettingsTab} />;
}
