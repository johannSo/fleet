"use client";

import clsx from "clsx";
import { ArrowUpCircle, Check, Download, KeyRound, LogOut, Moon, Palette, ShieldCheck, Smartphone, Sun, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ACCENTS, DEFAULT_ACCENT, type Accent, type ThemeChoice } from "@/lib/appearance";
import { SETTINGS_TABS, type SettingsTab } from "@/lib/settings-tabs";
import { useActions } from "./actions";
import { setAccent, setReduceMotion, setSparklines, setTheme, useAppearance } from "./appearance";
import { useFleet } from "./fleet-provider";
import { useInstallPrompt, useMe } from "./pwa";
import { Badge, Button, Card, Meter, Segmented, SettingRow, Toggle } from "./ui";
import { useVersion } from "./version";

const ACCENT_LABEL: Record<Accent, string> = { blue: "Blue", green: "Green", orange: "Orange", violet: "Violet", pink: "Pink", mono: "Mono" };

const INTRO: Record<SettingsTab, string> = {
  account: "The one account that signs in to this panel from other devices.",
  appearance: "Pick how Fleet looks: one accent colour on black and white.",
  devices: "Phones and other browsers signed in to this panel.",
  updates: "Which version of Fleet this panel runs, and whether a newer one is out.",
};

export function SettingsView({ tab }: { tab: SettingsTab }) {
  const router = useRouter();
  return (
    <div className="mx-auto max-w-[1440px] px-3 pt-4 pb-10 sm:px-6 md:pt-8 lg:px-8">
      <div className="mb-6 max-md:mb-4 max-md:px-1">
        <h1 className="text-[28px] leading-[1.1] font-semibold tracking-[-0.03em] text-fg max-md:hidden">Settings</h1>
        <p className="mt-2 text-[14px] text-fg-3 max-md:mt-0">{INTRO[tab]}</p>
      </div>
      <Segmented
        label="Settings"
        className="mb-6 max-md:mb-4"
        items={SETTINGS_TABS.map((t) => ({ id: t.id, label: t.label }))}
        value={tab}
        onChange={(t) => router.push(`/settings/${t}`)}
      />
      {tab === "appearance" && <AppearanceSettings />}
      {tab === "account" && <AccountSettings />}
      {tab === "devices" && <DeviceSettings />}
      {tab === "updates" && <UpdateSettings />}
    </div>
  );
}

/* ---------------- appearance ---------------- */

function AppearanceSettings() {
  const a = useAppearance();
  const others = ACCENTS.filter((x) => x !== a.accent).slice(0, 2);
  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_336px]">
      <div className="space-y-5 max-md:space-y-3">
        <Card title="Accent colour" icon={Palette} right={`Default: ${ACCENT_LABEL[DEFAULT_ACCENT]}`}>
          <div role="radiogroup" aria-label="Accent colour" className="flex flex-wrap gap-x-5 gap-y-4 pt-1">
            {ACCENTS.map((x) => (
              <AccentSwatch key={x} accent={x} selected={a.accent === x} onSelect={() => setAccent(x)} />
            ))}
          </div>
          <p className="mt-4 text-[14px] leading-relaxed text-fg-2">
            The accent marks the main action, charts, meters and what is selected. Everything else stays black and white.
          </p>
        </Card>

        <Card title="Theme" icon={a.resolved === "dark" ? Moon : Sun}>
          <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-3 py-1 max-sm:gap-2">
            {(["light", "dark", "system"] as ThemeChoice[]).map((t) => (
              <ThemePreview key={t} theme={t} accent={a.accent} selected={a.theme === t} onSelect={() => setTheme(t)} />
            ))}
          </div>
        </Card>

        <Card title="Interface" inset="plain">
          <SettingRow title="Sparklines in the sidebar" help="A small CPU line next to each online machine.">
            <Toggle label="Sparklines in the sidebar" checked={a.sparklines} onChange={setSparklines} />
          </SettingRow>
          <SettingRow title="Reduce motion" help="Follows your system setting unless turned on here.">
            <Toggle label="Reduce motion" checked={a.reduceMotion} onChange={setReduceMotion} />
          </SettingRow>
        </Card>
        <p className="px-1 text-[13px] text-fg-3">Saved on this device only. Your phone and laptop can each look different.</p>
      </div>

      <Card title="Preview" right="live" className="max-xl:hidden">
        <div className="space-y-3 py-1">
          <AccentSample accent={a.accent} theme={a.resolved} label={`${ACCENT_LABEL[a.accent]} · selected`} />
          {others.map((x) => (
            <AccentSample key={x} accent={x} theme={a.resolved} label={ACCENT_LABEL[x]} />
          ))}
        </div>
      </Card>
    </div>
  );
}

function AccentSwatch({ accent, selected, onSelect }: { accent: Accent; selected: boolean; onSelect: () => void }) {
  const color = `var(--color-swatch-${accent})`;
  return (
    <button role="radio" aria-checked={selected} onClick={onSelect} className="group flex w-12 cursor-pointer flex-col items-center gap-2">
      <span
        className={clsx("grid size-10 place-items-center rounded-full transition-shadow", accent === "mono" && !selected && "ring-1 ring-line-strong")}
        style={{
          background: color,
          boxShadow: selected ? `0 0 0 2px var(--color-well), 0 0 0 4px ${color}` : undefined,
        }}
      >
        {selected && <Check size={18} strokeWidth={2.75} className={accent === "mono" ? "text-paper" : "text-white"} />}
      </span>
      <span className={clsx("text-[12px]", selected ? "font-medium text-fg" : "text-fg-3 group-hover:text-fg")}>{ACCENT_LABEL[accent]}</span>
    </button>
  );
}

/** A miniature of the panel: chrome strip, paper with two wells and an accent pill. */
function Miniature({ theme, accent }: { theme: "light" | "dark"; accent: Accent }) {
  return (
    <div data-theme={theme} data-accent={accent} className="flex h-full w-full bg-chrome">
      <div className="w-[29%] space-y-1.5 px-2.5 pt-3">
        <div className="h-1 w-3/5 rounded-full bg-chrome-fg" />
        <div className="h-1 w-4/5 rounded-full bg-chrome-raised" />
        <div className="h-1 w-4/5 rounded-full bg-chrome-raised" />
      </div>
      <div className="mt-1.5 mr-1.5 flex-1 rounded-t-[8px] bg-paper p-3 [box-shadow:inset_0_0_0_1px_var(--color-line)]">
        <div className="h-1 w-1/2 rounded-full bg-fg" />
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="h-10 rounded-[6px] border border-line bg-well" />
          <div className="h-10 rounded-[6px] border border-line bg-well" />
        </div>
        <div className="mt-2.5 h-2 w-2/5 rounded-full bg-accent" />
      </div>
    </div>
  );
}

function ThemePreview({ theme, accent, selected, onSelect }: { theme: ThemeChoice; accent: Accent; selected: boolean; onSelect: () => void }) {
  const label = theme === "light" ? "Light" : theme === "dark" ? "Dark" : "Match system";
  return (
    <button role="radio" aria-checked={selected} onClick={onSelect} className="group flex min-w-0 cursor-pointer flex-col gap-2.5 text-left">
      <span
        className={clsx(
          "relative block h-28 overflow-hidden rounded-[13px] transition-shadow max-sm:h-20",
          selected ? "ring-2 ring-accent" : "ring-1 ring-line-strong group-hover:ring-fg-3",
        )}
      >
        {theme === "system" ? (
          <>
            <span className="absolute inset-0">
              <Miniature theme="dark" accent={accent} />
            </span>
            <span className="absolute inset-0 [clip-path:inset(0_50%_0_0)]">
              <Miniature theme="light" accent={accent} />
            </span>
          </>
        ) : (
          <Miniature theme={theme} accent={accent} />
        )}
      </span>
      <span className="flex items-center gap-2 px-0.5">
        <span
          className={clsx(
            "grid size-[18px] shrink-0 place-items-center rounded-full",
            selected ? "bg-accent" : "bg-paper shadow-[inset_0_0_0_1.5px_var(--color-line-strong)]",
          )}
        >
          {selected && <span className="size-[7px] rounded-full bg-accent-ink" />}
        </span>
        <span className="truncate text-[14px] font-medium text-fg">{label}</span>
      </span>
    </button>
  );
}

/** A small card in a given accent: toggle, meter, primary button and a count badge. */
function AccentSample({ accent, theme, label }: { accent: Accent; theme: "light" | "dark"; label: string }) {
  const fleet = useFleet();
  const pending = Object.values(fleet.updates).reduce((n, u) => n + (u?.count ?? 0), 0) || 12;
  return (
    <div data-theme={theme} data-accent={accent} className="card rounded-[13px] px-4 py-4">
      <div className="flex items-center gap-3">
        <span className="flex-1 text-[14px] font-medium text-fg">{label}</span>
        <Toggle label={`${label} toggle`} checked onChange={() => {}} />
      </div>
      <Meter value={60} tone="accent" className="mt-4" />
      <div className="mt-4 flex items-center gap-2">
        <Button variant="primary" size="sm" tabIndex={-1}>
          Update
        </Button>
        <Badge tone="accent" mono>
          {pending}
        </Badge>
      </div>
    </div>
  );
}

/* ---------------- account, devices, updates ---------------- */

function AccountSettings() {
  const me = useMe();
  const actions = useActions();
  const signOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.replace("/login");
  };
  return (
    <div className="max-w-[760px] space-y-5">
      <Card title="Account" icon={UserRound} inset="plain">
        {!me ? (
          <div className="skeleton my-3 h-10 rounded-[10px]" />
        ) : !me.account ? (
          <SettingRow title="No account yet" help="No other device can sign in until it exists (paired devices still work).">
            <Link href="/login">
              <Button variant="primary">Create the account</Button>
            </Link>
          </SettingRow>
        ) : (
          <>
            <SettingRow title={<span className="font-mono">{me.username}</span>} help="Signs in to this panel from other devices.">
              {me.totp ? (
                <Badge tone="ok" icon={ShieldCheck}>
                  two-factor on
                </Badge>
              ) : (
                <Badge tone="warn">two-factor off</Badge>
              )}
            </SettingRow>
            <SettingRow title="Password and two-factor" help="Change the password, or turn two-factor sign-in on or off.">
              <Button variant="secondary" icon={KeyRound} onClick={actions.account}>
                Manage
              </Button>
            </SettingRow>
          </>
        )}
        {me && !me.local && (
          <SettingRow title="Sign out" help={me.device?.name ? `Signs out ${me.device.name}.` : "Signs out this device."}>
            <Button variant="danger" icon={LogOut} onClick={signOut}>
              Sign out
            </Button>
          </SettingRow>
        )}
      </Card>
    </div>
  );
}

function DeviceSettings() {
  const actions = useActions();
  const install = useInstallPrompt();
  return (
    <div className="max-w-[760px] space-y-5">
      <Card title="Devices" icon={Smartphone} inset="plain">
        <SettingRow title="Add a device" help="Scan a one-time code with your phone's camera. Lists every signed-in device too, so you can sign them out.">
          <Button variant="primary" icon={Smartphone} onClick={actions.devices}>
            Add a device
          </Button>
        </SettingRow>
        {install.canInstall && (
          <SettingRow title="Install app" help="Add Fleet to this device's home screen or app list.">
            <Button variant="secondary" icon={Download} onClick={install.prompt}>
              Install
            </Button>
          </SettingRow>
        )}
        {install.iosHint && <SettingRow title="Install on iPhone" help="Tap Share, then Add to Home Screen." />}
      </Card>
    </div>
  );
}

function UpdateSettings() {
  const version = useVersion();
  const info = version.info;
  return (
    <div className="max-w-[760px] space-y-5">
      <Card title="Fleet" icon={ArrowUpCircle} inset="plain">
        <SettingRow
          title={info ? <span className="font-mono">v{info.current}</span> : "Checking…"}
          help={
            !info
              ? undefined
              : info.updateAvailable && info.latest
                ? `Fleet v${info.latest.version} is out.`
                : info.latest
                  ? "This is the latest release."
                  : info.error
                    ? `Couldn't check for a new release: ${info.error}`
                    : "No release published yet."
          }
        >
          {info && (
            <Button variant={info.updateAvailable ? "primary" : "secondary"} onClick={version.open}>
              {info.updateAvailable ? "How to update" : "Details"}
            </Button>
          )}
        </SettingRow>
        <SettingRow
          title="Check for releases"
          help={
            <>
              Looks for a newer Fleet on GitHub every few hours. Turn it off with <span className="font-mono text-[12px]">FLEET_UPDATE_CHECK=0</span>.
            </>
          }
        >
          {info?.checkedAt && <span className="shrink-0 text-[13px] text-fg-3">checked {new Date(info.checkedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>}
        </SettingRow>
      </Card>
    </div>
  );
}
