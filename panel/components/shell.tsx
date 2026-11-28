"use client";

import clsx from "clsx";
import {
  Activity,
  ArrowUpCircle,
  Play,
  ChevronLeft,
  ChevronRight,
  CloudDownload,
  Download,
  Globe,
  LayoutGrid,
  LogOut,
  Menu as MenuIcon,
  Pencil,
  Plus,
  Puzzle,
  RefreshCw,
  Search,
  Server,
  Settings,
  ShieldAlert,
  Smartphone,
  Sparkles,
  SquareTerminal,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, useSyncExternalStore } from "react";
import { Toaster, toast } from "sonner";
import { pct } from "@/lib/format";
import { ActionsProvider, useActions } from "./actions";
import { Sparkline } from "./charts";
import { CommandPalette, usePalette } from "./command-palette";
import { FleetProvider, useFleet } from "./fleet-provider";
import { NodeIcon, kindLabel } from "./node-icon";
import { TerminalDock } from "./terminal-dock";
import { TerminalProvider, useTerminals } from "./terminal-provider";
import { AppearanceSync, useAppearance } from "./appearance";
import { Button, IconButton, Kbd, Modal, StatusDot, Tooltip } from "./ui";
import { useInstallPrompt, useMe } from "./pwa";
import { VersionIndicator, VersionLabel, VersionProvider, useVersion } from "./version";
import { settingsTabLabel } from "@/lib/settings-tabs";
import { FleetMark } from "./fleet-mark";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <AppearanceSync>
    <FleetProvider>
      <VersionProvider>
      <TerminalProvider>
        <ActionsProvider>
          <CommandPalette>
            <div className="flex h-dvh overflow-hidden bg-chrome">
              <Sidebar />
              {/* the main panel floats on the chrome; the terminal dock sits on the chrome under it */}
              <div className="relative flex min-w-0 flex-1 flex-col md:pt-2 md:pr-2">
                <MobileTopbar />
                <div className="sheet relative flex min-h-0 flex-1 flex-col overflow-hidden max-md:rounded-t-[22px] md:rounded-[20px]">
                  <Topbar />
                  <ConnectionBanner />
                  <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[calc(84px+env(safe-area-inset-bottom))] md:pb-0">
                    {children}
                  </main>
                </div>
                <TerminalDock />
              </div>
            </div>
            <BottomNav />
            <Suspense fallback={null}>
              <UrlEffects />
            </Suspense>
            <Toaster
              position="bottom-right"
              offset={{ bottom: 60, right: 16 }}
              mobileOffset={{ bottom: "calc(92px + env(safe-area-inset-bottom))", left: 12, right: 12 }}
              toastOptions={{
                classNames: {
                  toast:
                    "!bg-paper !border !border-line !text-fg !rounded-[16px] !shadow-[0_20px_50px_-16px_rgb(0_0_0/0.35)] !font-sans",
                  title: "!text-[14px] !font-medium",
                  description: "!text-[13px] !text-fg-3 !whitespace-pre-line",
                  actionButton: "!bg-accent !text-accent-ink !font-medium !rounded-full",
                },
              }}
            />
          </CommandPalette>
        </ActionsProvider>
      </TerminalProvider>
      </VersionProvider>
    </FleetProvider>
    </AppearanceSync>
  );
}

/** Handles ?terminal=1 (home-screen shortcut) and ?paired=1 (just scanned a pairing code). */
function UrlEffects() {
  const params = useSearchParams();
  const router = useRouter();
  const term = useTerminals();
  const { setDock } = term;
  useEffect(() => {
    if (params.get("terminal") === "1") {
      setDock("open");
      router.replace("/");
    }
    if (params.get("paired") === "1") {
      const standalone = window.matchMedia("(display-mode: standalone)").matches;
      toast.success("This device is signed in", {
        description: standalone
          ? undefined
          : /iPhone|iPad/.test(navigator.userAgent)
            ? "Install it: tap Share, then Add to Home Screen."
            : "Install it from the browser menu: Add to Home screen / Install app.",
        duration: 10_000,
      });
      router.replace("/");
    }
  }, [params, router, setDock]);
  return null;
}

function NavLink({ href, icon: Icon, children, badge }: { href: string; icon: typeof LayoutGrid; children: React.ReactNode; badge?: React.ReactNode }) {
  const path = usePathname();
  const active = href === "/" ? path === "/" : path.startsWith(href);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={clsx(
        "flex h-9 items-center gap-3 rounded-[10px] px-2.5 text-[14px] font-medium transition-colors",
        active ? "bg-chrome-raised text-chrome-fg" : "text-chrome-fg-2 hover:bg-chrome-raised/60 hover:text-chrome-fg",
      )}
    >
      <Icon size={17} strokeWidth={1.9} />
      <span className="flex-1">{children}</span>
      {badge}
    </Link>
  );
}

function MachineRow({ id, onNavigate, big }: { id: string; onNavigate?: () => void; big?: boolean }) {
  const fleet = useFleet();
  const path = usePathname();
  const { sparklines } = useAppearance();
  const n = fleet.nodes.find((x) => x.id === id)!;
  const st = fleet.displayStatus(n.id);
  const m = fleet.states[n.id]?.metrics;
  const active = path === `/nodes/${n.id}`;
  const upd = fleet.updates[n.id];
  const hist = (fleet.history[n.id] ?? []).slice(-20).map((x) => x.cpu);
  const down = st === "offline" || st === "powered-off";
  const status = st === "online" || st === "unknown" ? null : st === "offline" ? "offline" : st.replace("-", " ");

  if (big) {
    return (
      <Link
        href={`/nodes/${n.id}`}
        onClick={onNavigate}
        className="group relative flex items-center gap-3 rounded-[13px] px-3 py-3 transition-colors active:bg-well"
      >
        <NodeIcon kind={n.kind} size={40} dim={down} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className={clsx("font-mono text-[15px] font-medium", down ? "text-fg-3" : "text-fg")}>{n.id}</span>
            {(upd?.count ?? 0) > 0 && <span className="rounded-full bg-accent-soft px-1.5 text-[11px] leading-[18px] font-medium text-accent tabular">{upd!.count}</span>}
          </div>
          <div className="flex items-center gap-1.5 truncate text-[12.5px] text-fg-3">
            <StatusDot status={st} size={6} />
            {kindLabel(n.kind)}
            {status && ` · ${status}`}
            {m && st === "online" && ` · CPU ${pct(m.cpu)}`}
          </div>
        </div>
        {m && st === "online" && sparklines && (
          <div className="h-7 w-16 shrink-0 text-accent" aria-label={`CPU ${pct(m.cpu)}`}>
            <Sparkline values={hist} color="var(--color-accent)" height={28} width={64} max={Math.max(25 / 1.2, ...hist.map((v) => v ?? 0)) * 1.2} />
          </div>
        )}
        <ChevronRight size={16} className="text-fg-4" />
      </Link>
    );
  }

  return (
    <Link
      href={`/nodes/${n.id}`}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={clsx(
        "group relative flex items-center gap-3 rounded-[10px] py-2 pr-2 pl-3 transition-colors",
        active ? "bg-chrome-raised" : "hover:bg-chrome-raised/60",
      )}
    >
      <StatusDot status={st} size={7} />
      <div className="min-w-0 flex-1">
        <div className="truncate font-mono text-[13.5px] leading-5 font-medium text-chrome-fg">{n.id}</div>
        <div className="truncate text-[12px] leading-4 text-chrome-fg-3">
          {kindLabel(n.kind)}
          {n.local && st === "online" && " · this machine"}
          {status && ` · ${status}`}
        </div>
      </div>
      {m && st === "online" && sparklines && (
        <Tooltip content={`CPU ${pct(m.cpu)}`} side="right">
          <div className="h-5 w-11 shrink-0" aria-label={`CPU ${pct(m.cpu)}`}>
            <Sparkline values={hist} color="var(--color-accent)" height={20} width={44} max={Math.max(25 / 1.2, ...hist.map((v) => v ?? 0)) * 1.2} />
          </div>
        </Tooltip>
      )}
      {(upd?.count ?? 0) > 0 && (
        <Tooltip content={`${upd!.count} pending update${upd!.count === 1 ? "" : "s"}`} side="right">
          <span className="rounded-full bg-accent-soft px-2 text-[12px] leading-[22px] font-medium text-accent tabular">{upd!.count}</span>
        </Tooltip>
      )}
    </Link>
  );
}

function Sidebar() {
  const fleet = useFleet();
  const term = useTerminals();
  const actions = useActions();
  const me = useMe();
  const path = usePathname();
  const running = term.sessions.filter((s) => !s.exited).length;
  const local = fleet.nodes.find((n) => n.local);
  const online = fleet.nodes.filter((n) => fleet.states[n.id]?.status === "online").length;

  return (
    <aside className="hidden w-[240px] shrink-0 flex-col bg-chrome px-3 pt-3.5 pb-3 md:flex">
      <div className="flex h-10 items-center gap-2.5 px-1">
        <FleetMark size={30} />
        <span className="text-[15px] font-semibold text-chrome-fg">Fleet</span>
        <span className="ml-auto">
          <VersionLabel />
        </span>
      </div>

      <nav className="mt-4 space-y-0.5">
        <NavLink href="/" icon={LayoutGrid}>
          Overview
        </NavLink>
        <NavLink href="/network" icon={Globe}>
          Network
        </NavLink>
        <NavLink href="/proxy" icon={Sparkles}>
          AI proxy
        </NavLink>
        <NavLink href="/skill" icon={Puzzle}>
          Claude skill
        </NavLink>
        <NavLink
          href="/activity"
          icon={Activity}
          badge={
            running > 0 ? (
              <span className="flex items-center gap-1.5 rounded-full bg-chrome-raised px-2 font-mono text-[11px] leading-5 text-chrome-fg-2">
                <StatusDot status="online" size={5} />
                {running}
              </span>
            ) : null
          }
        >
          Activity
        </NavLink>
      </nav>

      <div className="mt-7 flex items-center gap-2 pr-0.5 pb-2 pl-2.5">
        <span className="text-[11px] font-semibold tracking-[0.1em] text-chrome-fg-3 uppercase">Machines</span>
        <span className="ml-auto text-[12px] text-chrome-fg-3 tabular">{fleet.loaded ? `${online} of ${fleet.nodes.length} online` : ""}</span>
        <Tooltip content="Add machine" side="right">
          <button
            onClick={actions.addMachine}
            aria-label="Add machine"
            className="grid size-6 cursor-pointer place-items-center rounded-full text-chrome-fg-2 transition-colors hover:bg-chrome-raised hover:text-chrome-fg"
          >
            <Plus size={16} />
          </button>
        </Tooltip>
      </div>
      <div className="-mx-1 min-h-0 flex-1 space-y-0.5 overflow-y-auto px-1 [scrollbar-color:var(--color-chrome-line)_transparent]">
        {!fleet.loaded && [0, 1, 2, 3].map((i) => <div key={i} className="mx-1 my-1.5 h-9 animate-pulse rounded-[10px] bg-chrome-raised" />)}
        {fleet.nodes.map((n) => (
          <MachineRow key={n.id} id={n.id} />
        ))}
        {fleet.loaded && fleet.nodes.length === 0 && (
          <button onClick={actions.addMachine} className="w-full cursor-pointer rounded-[10px] border border-dashed border-chrome-line px-3 py-3 text-left text-[12.5px] text-chrome-fg-3 hover:text-chrome-fg">
            No machines yet. <span className="text-chrome-fg">Add one</span>
          </button>
        )}
      </div>

      <div className="mt-2 space-y-0.5 border-t border-chrome-line pt-3">
        <VersionIndicator />
        {me && !me.account && (
          <Link
            href="/login"
            className="mb-1 flex w-full items-start gap-2.5 rounded-[10px] border border-chrome-line px-2.5 py-2 text-[12.5px] leading-snug text-chrome-fg-2 hover:bg-chrome-raised"
          >
            <ShieldAlert size={15} className="mt-px shrink-0 text-warn" />
            <span>
              <span className="font-medium text-chrome-fg">Create the login account</span> so other devices can sign in.
            </span>
          </Link>
        )}
        <button
          onClick={actions.devices}
          className="flex h-9 w-full cursor-pointer items-center gap-3 rounded-[10px] px-2.5 text-[14px] font-medium text-chrome-fg-2 transition-colors hover:bg-chrome-raised/60 hover:text-chrome-fg"
        >
          <Smartphone size={17} strokeWidth={1.9} />
          Add a device
        </button>
        <Link
          href="/settings/appearance"
          aria-current={path.startsWith("/settings") ? "page" : undefined}
          className={clsx(
            "flex h-9 w-full items-center gap-3 rounded-[10px] px-2.5 text-[14px] font-medium transition-colors",
            path.startsWith("/settings") ? "bg-chrome-raised text-chrome-fg" : "text-chrome-fg-2 hover:bg-chrome-raised/60 hover:text-chrome-fg",
          )}
        >
          <Settings size={17} strokeWidth={1.9} />
          Settings
          {me?.username && <span className="ml-auto truncate font-mono text-[11px] text-chrome-fg-3">{me.username}</span>}
        </Link>
        <div className="flex items-center gap-2 px-2.5 pt-2 text-[12px] text-chrome-fg-3">
          <span className={clsx("size-1.5 shrink-0 rounded-full", term.connected ? "bg-ok" : "bg-bad")} />
          <span className="truncate">
            {term.connected ? "Live" : "Reconnecting…"} · panel on <span className="font-mono text-chrome-fg-2">{local?.id ?? "localhost"}</span>
          </span>
        </div>
      </div>
    </aside>
  );
}

const subscribeClock = (cb: () => void) => {
  const t = setInterval(cb, 1000);
  return () => clearInterval(t);
};
/** Wall clock that ticks every second; null during SSR so hydration matches. */
function useClock(): number | null {
  return useSyncExternalStore(
    subscribeClock,
    () => Math.floor(Date.now() / 1000) * 1000,
    () => null,
  );
}

/** Refresh button that also carries the "live" state: a dot when polling is stale or failing. */
function RefreshButton() {
  const fleet = useFleet();
  const now = useClock();
  const stale = fleet.lastFetch && now ? now - fleet.lastFetch > 10_000 : false;
  const label = fleet.fetchError
    ? `Polling failed: ${fleet.fetchError}`
    : !fleet.loaded || !now || !fleet.lastFetch
      ? "Connecting…"
      : `Live · updated ${Math.max(0, Math.round((now - fleet.lastFetch) / 1000))}s ago. Refresh now`;
  return (
    <span className="relative">
      <IconButton icon={RefreshCw} label={label} size={38} onClick={() => fleet.refresh()} />
      {(fleet.fetchError || stale) && <span className="pointer-events-none absolute top-0.5 right-0.5 size-2 rounded-full bg-bad ring-2 ring-paper" />}
    </span>
  );
}

function Topbar() {
  const path = usePathname();
  const palette = usePalette();
  const actions = useActions();
  const nodeId = path.startsWith("/nodes/") ? decodeURIComponent(path.split("/")[2] ?? "") : null;

  const crumbs: { label: string; href?: string; mono?: boolean }[] = [{ label: "Fleet", href: "/" }];
  if (nodeId) crumbs.push({ label: nodeId, mono: true });
  else if (path === "/activity") crumbs.push({ label: "Activity" });
  else if (path === "/skill") crumbs.push({ label: "Claude skill" });
  else if (path === "/machines") crumbs.push({ label: "Machines" });
  else if (path === "/network") crumbs.push({ label: "Network" });
  else if (path.startsWith("/settings")) {
    crumbs.splice(0, 1, { label: "Settings", href: "/settings/appearance" });
    crumbs.push({ label: settingsTabLabel(path.split("/")[2]) });
  } else if (path.startsWith("/proxy")) {
    const tab = path.split("/")[2];
    crumbs.push(tab ? { label: "AI proxy", href: "/proxy" } : { label: "AI proxy" });
    if (tab) crumbs.push({ label: { accounts: "Accounts", keys: "API keys", models: "Models", usage: "Usage", traffic: "Traffic", logs: "Logs", settings: "Settings" }[tab] ?? tab });
  }
  else crumbs.push({ label: "Overview" });

  return (
    <header className="hidden h-16 shrink-0 items-center gap-4 border-b border-line px-5 md:flex lg:pl-8">
      <nav className="flex min-w-0 flex-1 basis-0 items-center gap-2 text-[14px]" aria-label="Breadcrumb">
        {crumbs.map((c, i) => (
          <span key={i} className="flex min-w-0 items-center gap-2">
            {i > 0 && <ChevronRight size={14} className="shrink-0 text-fg-3" />}
            {c.href && i < crumbs.length - 1 ? (
              <Link href={c.href} className="text-fg-3 hover:text-fg">
                {c.label}
              </Link>
            ) : (
              <span className={clsx("truncate font-medium text-fg", c.mono && "font-mono")}>{c.label}</span>
            )}
          </span>
        ))}
      </nav>

      <button
        onClick={() => palette.setOpen(true)}
        className="flex h-[38px] w-full max-w-[420px] shrink cursor-pointer items-center gap-2.5 rounded-full border border-line bg-paper pr-1.5 pl-3.5 text-[14px] text-fg-3 transition-colors hover:border-line-strong"
      >
        <Search size={16} />
        <span className="flex-1 truncate text-left">Search machines and actions</span>
        <Kbd>Ctrl</Kbd>
        <Kbd>K</Kbd>
      </button>

      <div className="flex flex-1 basis-0 items-center justify-end gap-2">
        {!path.startsWith("/settings") && <RefreshButton />}
        {nodeId ? (
          <IconButton icon={Pencil} label="Edit machine" size={38} onClick={() => actions.editMachine(nodeId)} />
        ) : (
          !path.startsWith("/settings") && (
            <Button variant="secondary" icon={Play} onClick={() => actions.run()} className="max-lg:hidden">
              Run command
            </Button>
          )
        )}
      </div>
    </header>
  );
}

function ConnectionBanner() {
  const fleet = useFleet();
  if (!fleet.fetchError) return null;
  return (
    <div className="flex shrink-0 items-center justify-center gap-2 border-b border-line bg-warn/10 px-4 py-1.5 text-[13px] font-medium text-warn">
      <StatusDot status="rebooting" size={6} /> Can&apos;t reach the panel. Reconnecting…
    </div>
  );
}

/* ---------------- mobile chrome ---------------- */

function MobileTopbar() {
  const path = usePathname();
  const palette = usePalette();
  const fleet = useFleet();
  const nodeId = path.startsWith("/nodes/") ? decodeURIComponent(path.split("/")[2] ?? "") : null;
  const online = fleet.nodes.filter((n) => fleet.states[n.id]?.status === "online").length;
  const title =
    nodeId ??
    (path === "/activity"
      ? "Activity"
      : path === "/machines"
        ? "Machines"
        : path === "/network"
          ? "Network"
          : path === "/skill"
            ? "Claude skill"
            : path.startsWith("/proxy")
              ? "AI proxy"
              : path.startsWith("/settings")
                ? "Settings"
                : "Overview");
  const sub = nodeId
    ? kindLabel(fleet.nodes.find((n) => n.id === nodeId)?.kind ?? "other")
    : fleet.loaded
      ? `${fleet.nodes.length} machine${fleet.nodes.length === 1 ? "" : "s"} · ${online} online`
      : "Connecting…";

  return (
    <header className="flex shrink-0 items-end bg-chrome pt-[env(safe-area-inset-top)] md:hidden">
      <div className="flex h-[68px] w-full items-center gap-3 px-4">
        {nodeId ? (
          <Link href="/machines" aria-label="Back to machines" className="-ml-1.5 grid size-11 place-items-center rounded-full text-chrome-fg active:bg-chrome-raised">
            <ChevronLeft size={24} />
          </Link>
        ) : (
          <Link href="/" className="grid place-items-center" aria-label="Overview">
            <FleetMark size={30} />
          </Link>
        )}
        <div className="min-w-0 flex-1">
          <div className={clsx("truncate text-[17px] leading-6 font-semibold tracking-[-0.01em] text-chrome-fg", nodeId && "font-mono font-medium")}>{title}</div>
          <div className="truncate text-[12px] leading-4 text-chrome-fg-2">
            {fleet.fetchError ? <span className="text-warn">Reconnecting…</span> : sub}
          </div>
        </div>
        <button
          onClick={() => palette.setOpen(true)}
          aria-label="Search"
          className="grid size-11 place-items-center rounded-full border border-chrome-line text-chrome-fg active:bg-chrome-raised"
        >
          <Search size={20} />
        </button>
      </div>
    </header>
  );
}

function BottomNav() {
  const path = usePathname();
  const term = useTerminals();
  const fleet = useFleet();
  const version = useVersion();
  const [sheet, setSheet] = useState<"more" | null>(null);
  const running = term.sessions.filter((s) => !s.exited).length;
  const termOpen = term.dock !== "closed";
  const pending = Object.values(fleet.updates).reduce((a, u) => a + (u?.count ?? 0), 0);
  const inMore = ["/activity", "/network", "/skill", "/proxy", "/settings"].some((p) => path.startsWith(p));

  const items: { key: string; label: string; icon: typeof LayoutGrid; href?: string; onClick?: () => void; active: boolean; badge?: React.ReactNode }[] = [
    { key: "overview", label: "Overview", icon: LayoutGrid, href: "/", active: path === "/" && !termOpen && !sheet },
    {
      key: "machines",
      label: "Machines",
      icon: Server,
      href: "/machines",
      active: (path === "/machines" || path.startsWith("/nodes/")) && !termOpen && !sheet,
      badge: pending ? <span className="absolute -top-0.5 -right-1 size-2.5 rounded-full bg-accent ring-2 ring-paper" /> : null,
    },
    {
      key: "terminal",
      label: "Terminal",
      icon: SquareTerminal,
      onClick: () => term.setDock(termOpen ? "closed" : "open"),
      active: termOpen,
      badge: running ? (
        <span className="absolute -top-1.5 -right-2.5 min-w-[18px] rounded-full bg-accent px-1 text-center text-[11px] leading-[18px] font-semibold text-accent-ink ring-2 ring-paper tabular">{running}</span>
      ) : null,
    },
    {
      key: "more",
      label: "More",
      icon: MenuIcon,
      onClick: () => setSheet("more"),
      active: sheet === "more" || (inMore && !termOpen && !sheet),
      badge: version.info?.updateAvailable ? <span className="absolute -top-0.5 -right-1 size-2.5 rounded-full bg-accent ring-2 ring-paper" /> : null,
    },
  ];

  return (
    <>
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper pb-[max(env(safe-area-inset-bottom),12px)] md:hidden"
        aria-label="Main"
      >
        <div className="grid h-[64px] grid-cols-4">
          {items.map((it) => {
            const inner = (
              <>
                <span className="relative grid h-7 place-items-center">
                  <it.icon size={22} strokeWidth={1.8} />
                  {it.badge}
                </span>
                <span className="text-[11px] font-medium">{it.label}</span>
              </>
            );
            const cls = clsx(
              "relative flex flex-col items-center justify-center gap-0.5 transition-colors",
              it.active ? "text-accent" : "text-fg-3",
            );
            return it.href ? (
              <Link
                key={it.key}
                href={it.href}
                aria-current={it.active ? "page" : undefined}
                className={cls}
                onClick={() => {
                  setSheet(null);
                  term.setDock("closed");
                }}
              >
                {inner}
              </Link>
            ) : (
              <button key={it.key} onClick={it.onClick} className={clsx(cls, "cursor-pointer")}>
                {inner}
              </button>
            );
          })}
        </div>
      </nav>
      <MoreSheet open={sheet === "more"} onClose={() => setSheet(null)} />
    </>
  );
}

/** Phone "Machines" tab: every machine as a big tappable row. */
export function MachinesView() {
  const fleet = useFleet();
  const actions = useActions();
  const online = fleet.nodes.filter((n) => fleet.states[n.id]?.status === "online").length;
  return (
    <div className="mx-auto max-w-2xl px-3 pt-3 pb-8 md:pt-7">
      <div className="flex items-center gap-2 px-2 pb-2">
        <p className="flex-1 text-[14px] text-fg-3">{fleet.loaded ? `${online} of ${fleet.nodes.length} online` : "Connecting…"}</p>
        <Button size="sm" variant="secondary" icon={Plus} onClick={actions.addMachine}>
          Add machine
        </Button>
      </div>
      <div className="card space-y-0.5 p-1.5">
        {fleet.loaded && fleet.nodes.length === 0 && (
          <button onClick={actions.addMachine} className="w-full cursor-pointer rounded-xl px-4 py-8 text-center text-[13.5px] text-fg-3 active:bg-well-2">
            No machines yet. <span className="text-accent">Add your first one</span>
          </button>
        )}
        {!fleet.loaded && [0, 1, 2, 3].map((i) => <div key={i} className="skeleton m-1 h-14 rounded-xl opacity-50" />)}
        {[...fleet.nodes]
          .sort((a, b) => Number(fleet.states[b.id]?.status === "online") - Number(fleet.states[a.id]?.status === "online"))
          .map((n) => (
            <MachineRow key={n.id} id={n.id} big />
          ))}
      </div>
    </div>
  );
}

function SheetItem({ icon: Icon, label, hint, onClick, tone }: { icon: typeof Search; label: string; hint?: string; onClick: () => void; tone?: "bad" | "accent" | "warn" }) {
  return (
    <button onClick={onClick} className="flex min-h-14 w-full cursor-pointer items-center gap-3.5 rounded-[13px] px-3 py-2.5 text-left active:bg-well">
      <span className={clsx("grid size-10 place-items-center rounded-full", tone === "bad" ? "bg-bad/10 text-bad" : tone === "accent" ? "bg-accent-soft text-accent" : tone === "warn" ? "bg-warn/12 text-warn" : "tile")}>
        <Icon size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={clsx("block text-[15px] font-medium", tone === "bad" ? "text-bad" : "text-fg")}>{label}</span>
        {hint && <span className="block truncate text-[13px] text-fg-3">{hint}</span>}
      </span>
      {tone !== "bad" && <ChevronRight size={16} className="text-fg-4" />}
    </button>
  );
}

function MoreSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const palette = usePalette();
  const actions = useActions();
  const fleet = useFleet();
  const me = useMe();
  const install = useInstallPrompt();
  const version = useVersion();
  const pending = Object.values(fleet.updates).reduce((a, u) => a + (u?.count ?? 0), 0);
  const go = (fn: () => void) => () => {
    onClose();
    setTimeout(fn, 180);
  };
  const signOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.replace("/login");
  };

  return (
    <Modal open={open} onClose={onClose} icon={MenuIcon} tone="neutral" title="More">
      <div className="-mx-2 space-y-0.5 pb-3">
        {version.info?.updateAvailable && version.info.latest && (
          <SheetItem icon={ArrowUpCircle} label={`Fleet v${version.info.latest.version} available`} hint={`This panel runs v${version.info.current}`} onClick={go(version.open)} tone="accent" />
        )}
        <SheetItem icon={Search} label="Search & actions" hint="Jump to a machine or run any action" onClick={go(() => palette.setOpen(true))} />
        <SheetItem icon={Globe} label="Network" hint="Your machines by subnet" onClick={go(() => router.push("/network"))} />
        <SheetItem icon={Activity} label="Activity" hint="Running and finished terminal sessions" onClick={go(() => router.push("/activity"))} />
        <SheetItem icon={Sparkles} label="AI proxy" hint="Subscriptions, API keys, usage" onClick={go(() => router.push("/proxy"))} />
        <SheetItem icon={Plus} label="Add machine" hint="Indexed automatically over ssh" onClick={go(actions.addMachine)} />
        <SheetItem icon={Puzzle} label="Claude skill" hint="Teach Claude Code your machines" onClick={go(() => router.push("/skill"))} />
        <SheetItem icon={Play} label="Run command" hint="On one or several machines" onClick={go(() => actions.run())} />
        <SheetItem icon={CloudDownload} label="Update machines" hint={pending ? `${pending} pending` : "Everything current"} onClick={go(() => actions.update([]))} />
        {me && !me.account && <SheetItem icon={ShieldAlert} label="Create the login account" hint="So other devices can sign in" onClick={go(() => router.push("/login"))} tone="warn" />}
        <SheetItem icon={Smartphone} label="Add a device" hint="Pairing code, signed-in devices" onClick={go(actions.devices)} />
        <SheetItem icon={Settings} label="Settings" hint="Appearance, account, devices, updates" onClick={go(() => router.push("/settings/appearance"))} />
        {me?.account && <SheetItem icon={UserRound} label="Account" hint={`${me.username ?? ""} · password, two-factor`} onClick={go(actions.account)} />}
        {install.canInstall && <SheetItem icon={Download} label="Install app" hint="Add Fleet to your home screen" onClick={go(install.prompt)} />}
        {install.iosHint && (
          <div className="well mx-3 my-2 px-3.5 py-3 text-[13px] leading-relaxed text-fg-3">
            <span className="font-medium text-fg-2">Install on iPhone:</span> tap <span className="text-fg-2">Share</span>, then{" "}
            <span className="text-fg-2">Add to Home Screen</span>.
          </div>
        )}
        {me && !me.local && <SheetItem icon={LogOut} label="Sign out" hint={me.device?.name} onClick={signOut} tone="bad" />}
      </div>
    </Modal>
  );
}
