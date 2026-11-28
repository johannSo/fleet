/** The tabs of the Settings screen, shared by the route (server) and the screen (client). */
export const SETTINGS_TABS = [
  { id: "account", label: "Account" },
  { id: "appearance", label: "Appearance" },
  { id: "devices", label: "Devices" },
  { id: "updates", label: "Updates" },
] as const;
export type SettingsTab = (typeof SETTINGS_TABS)[number]["id"];

export function settingsTabLabel(id: string | undefined): string {
  return SETTINGS_TABS.find((t) => t.id === id)?.label ?? "Appearance";
}
