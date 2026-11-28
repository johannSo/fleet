"use client";

import clsx from "clsx";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bell,
  CheckCircle2,
  Clock,
  CloudDownload,
  Copy,
  Cpu,
  Gauge,
  HardDrive,
  MemoryStick,
  MoreHorizontal,
  Play,
  Plus,
  Power,
  RefreshCw,
  RotateCw,
  Server,
  SquareTerminal,
  Thermometer,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ago, bytes, clockTime, duration, explainError, pct, rate } from "@/lib/format";
import type { FleetNode } from "@/lib/types";
import { updaterLabel, useActions } from "./actions";
import { Sparkline } from "./charts";
import { useFleet } from "./fleet-provider";
import { NodeIcon, kindLabel } from "./node-icon";
import { Badge, Button, Card, IconButton, Menu, Meter, Spinner, StatusDot, Tooltip, useCopy, usageText } from "./ui";

/** The machine's model (indexed), or its type ("Raspberry pi") before the first index. */
export function modelOf(node: FleetNode): string {
  const m = node.model || node.kind.replace("-", " ");
  return m.charAt(0).toUpperCase() + m.slice(1);
}

/** "Raspberry Pi 5 Model B, 8 GB" → "Raspberry Pi 5 Model B"; "Lenovo ThinkPad X1 Carbon 6th gen, 20KH" → "ThinkPad X1 Carbon 6th gen" */
export function shortModel(node: FleetNode): string {
  return modelOf(node).split(",")[0].replace(/^(Lenovo|Dell|HP|Apple|ASUS|Acer)\s+/i, "");
}

export function osOf(node: FleetNode, osName?: string): string {
  return (osName || node.os).split(/[,(]/)[0].trim();
}

export function LocalBadge() {
  return (
    <Tooltip content="The control panel runs on this machine">
      <span className="relative z-10">
        <Badge tone="outline">this machine</Badge>
      </span>
    </Tooltip>
  );
}

/** How a machine reports: through its fleet-agent, or probed over ssh. Hidden while it's unreachable. */
export function ReportingBadge({ node }: { node: FleetNode }) {
  const fleet = useFleet();
  const s = fleet.states[node.id];
  const a = fleet.agents[node.id];
  if (node.local || s?.status !== "online") return null;
  if (a?.connected && s.via === "agent") {
    const tip = [
      `Reports through fleet-agent ${a.version ?? ""}${a.build ? ` (build ${a.build.slice(0, 7)})` : ""}, connected ${ago(a.since)}`,
      a.outdated ? (a.updateError ? `Out of date and couldn't update itself: ${a.updateError}` : "Out of date: updating itself") : null,
    ]
      .filter(Boolean)
      .join("\n");
    return (
      <Tooltip content={<span className="whitespace-pre-line">{tip}</span>}>
        <span className="relative z-10">
          <Badge tone={a.outdated && a.updateError ? "warn" : "outline"}>
            agent{a.version ? <span className="font-mono opacity-80">{a.version}</span> : null}
          </Badge>
        </span>
      </Tooltip>
    );
  }
  const tip = a?.installed
    ? a.since
      ? `Agent not connected for ${ago(a.since).replace(/ ago$/, "")}, probing over ssh`
      : "Agent installed but never connected, probing over ssh"
    : "No agent installed, probing over ssh";
  return (
    <Tooltip content={tip}>
      <span className="relative z-10">
        <Badge tone={a?.installed ? "warn" : "outline"}>ssh</Badge>
      </span>
    </Tooltip>
  );
}

function latencyClass(ms: number | null) {
  if (ms == null) return undefined;
  return ms > 600 ? "text-bad" : ms > 300 ? "text-warn" : undefined;
}

function tempClass(c: number) {
  return c > 80 ? "text-bad" : c > 65 ? "text-warn" : undefined;
}

export function Overview() {
  const fleet = useFleet();
  const actions = useActions();
  const pending = Object.values(fleet.updates).reduce((a, u) => a + (u?.count ?? 0), 0);
  const online = fleet.nodes.filter((n) => fleet.states[n.id]?.status === "online");
  const isDown = (n: FleetNode) => ["offline", "powered-off"].includes(fleet.displayStatus(n.id));
  const cards = fleet.nodes.filter((n) => !isDown(n));
  const down = fleet.nodes.filter(isDown);

  return (
    <div className="mx-auto max-w-[1440px] px-3 pt-3 pb-8 sm:px-6 sm:pt-8 lg:px-8">
      <MobileSummary />
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4 max-sm:hidden">
        <div>
          <h1 className="text-[28px] leading-[1.1] font-semibold tracking-[-0.03em] text-fg">Overview</h1>
          <p className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-fg-3">
            {fleet.loaded ? (
              <>
                <span>
                  {fleet.nodes.length} machine{fleet.nodes.length === 1 ? "" : "s"}
                </span>
                <span className="flex items-center gap-1.5">
                  <StatusDot status="online" size={7} />
                  {online.length} online
                </span>
                {down.length > 0 && (
                  <span className="flex items-center gap-1.5">
                    <StatusDot status="offline" size={7} />
                    {down.length} unreachable
                  </span>
                )}
              </>
            ) : (
              "Connecting to your machines…"
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" icon={Plus} onClick={actions.addMachine}>
            Add machine
          </Button>
          <Button variant="primary" icon={CloudDownload} count={pending} onClick={() => actions.update([])}>
            Update machines
          </Button>
        </div>
      </div>

      {fleet.loaded && fleet.nodes.length === 0 && (
        <Card className="mx-auto mt-10 max-w-xl" inset="well" wellClassName="px-6 py-10 text-center">
          <div className="tile mx-auto mb-4 size-12">
            <Server size={22} />
          </div>
          <h2 className="text-[16px] font-semibold text-fg">No machines yet</h2>
          <p className="mx-auto mt-1.5 max-w-sm text-[14px] leading-relaxed text-fg-3">
            Add one with its address and ssh user. The panel indexes its hardware, addresses and what runs on it by itself.
          </p>
          <Button variant="primary" icon={Plus} className="mt-5" onClick={actions.addMachine}>
            Add your first machine
          </Button>
        </Card>
      )}

      {fleet.nodes.length > 0 && (
        <div className="max-sm:hidden">
          <Kpis />
        </div>
      )}

      {(!fleet.loaded || fleet.nodes.length > 0) && (
        <div className={clsx("grid grid-cols-1 items-start gap-5 max-sm:gap-3 sm:mt-5", fleet.nodes.length > 0 && "xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]")}>
          <div className="grid grid-cols-1 gap-5 max-sm:gap-3">
            {!fleet.loaded && [0, 1].map((i) => <div key={i} className="card skeleton h-[300px] opacity-60" />)}
            {cards.map((n, i) => (
              <NodeCard key={n.id} node={n} index={i} />
            ))}
          </div>
          {fleet.loaded && fleet.nodes.length > 0 && (
            <div className="max-sm:hidden">
              <Attention />
            </div>
          )}
        </div>
      )}

      {down.length > 0 && (
        <section id="unreachable" className="mt-5 max-sm:mt-3">
          <Card
            header={
              <div className="card-header">
                <StatusDot status="offline" size={8} />
                <h2 className="text-[14px] font-medium text-fg">Offline</h2>
                <span className="ml-auto text-[13px] text-fg-3 max-md:hidden">Unreachable is normal for laptops and desktops that are off.</span>
                <span className="ml-auto text-[13px] text-fg-3 tabular md:hidden">{down.length}</span>
              </div>
            }
            wellClassName="!p-0"
          >
            <div className="divide-y divide-line px-4 max-sm:px-3">
              {down.map((n) => (
                <OfflineRow key={n.id} node={n} />
              ))}
            </div>
          </Card>
        </section>
      )}
    </div>
  );
}

/* ---------------- phone summary ---------------- */

function MobileSummary() {
  const fleet = useFleet();
  const now = useNow(5000);
  const ms = fleet.nodes.map((n) => fleet.states[n.id]?.metrics).filter((m): m is NonNullable<typeof m> => !!m);
  const online = fleet.nodes.filter((n) => fleet.states[n.id]?.status === "online").length;
  const cpuVals = ms.map((m) => m.cpu).filter((v): v is number => v != null);
  const cpu = cpuVals.length ? cpuVals.reduce((a, b) => a + b, 0) / cpuVals.length : null;
  const memUsed = ms.reduce((a, m) => a + m.memUsed, 0);
  const memTotal = ms.reduce((a, m) => a + m.memTotal, 0);
  const live = !fleet.fetchError && !!fleet.lastFetch && (!now || now - fleet.lastFetch < 10_000);
  const issues = useIssues().filter((i) => i.kind !== "offline");
  const cells = [
    { label: "online", value: fleet.loaded ? `${online}/${fleet.nodes.length}` : "–" },
    { label: "avg CPU", value: pct(cpu) },
    { label: "memory", value: memTotal ? pct((memUsed / memTotal) * 100) : "–" },
  ];
  if (fleet.loaded && fleet.nodes.length === 0) return null;
  return (
    <div className="mb-3 space-y-3 sm:hidden">
      <Card
        title="Fleet"
        right={
          <span className="flex items-center gap-2 text-[14px] text-fg-3">
            <StatusDot status={live ? "online" : fleet.fetchError ? "offline" : "unknown"} size={8} />
            {live ? "Live" : fleet.fetchError ? "Disconnected" : "Connecting"}
          </span>
        }
        wellClassName="!px-0 !py-3"
      >
        <div className="grid grid-cols-3 divide-x divide-line">
          {cells.map((c) => (
            <div key={c.label} className="text-center">
              <div className="figure text-[24px] leading-tight font-semibold text-fg">{c.value}</div>
              <div className="mt-0.5 text-[12px] text-fg-3">{c.label}</div>
            </div>
          ))}
        </div>
      </Card>
      {issues.length > 0 && (
        <div className="card divide-y divide-line px-3">
          {issues.map((i) => (
            <AttentionRow key={i.key} issue={i} />
          ))}
        </div>
      )}
    </div>
  );
}

function useNow(ms: number) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, ms);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [ms]);
  return now;
}

/* ---------------- stat tiles ---------------- */

function StatTile({
  icon: Icon,
  label,
  value,
  sub,
  footer,
}: {
  icon: typeof Cpu;
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <Card
      className="min-h-[184px]"
      header={
        <div className="card-header !pb-2">
          <Icon size={15} className="text-fg-3" />
          <span className="text-[13px] font-medium text-fg-2">{label}</span>
        </div>
      }
      wellClassName="!px-4 !pt-4 !pb-3.5 flex flex-col"
    >
      <div className="figure text-[34px] leading-none font-semibold text-fg">{value}</div>
      <div className="mt-2 truncate text-[13px] text-fg-3">{sub}</div>
      {footer && <div className="mt-auto flex min-h-6 items-end pt-3.5">{footer}</div>}
    </Card>
  );
}

function Kpis() {
  const fleet = useFleet();
  const ms = fleet.nodes.map((n) => fleet.states[n.id]?.metrics).filter((m): m is NonNullable<typeof m> => !!m);
  const online = fleet.nodes.filter((n) => fleet.states[n.id]?.status === "online").length;
  const scope = online === fleet.nodes.length ? "all machines" : `${online} online`;

  const cpuVals = ms.map((m) => m.cpu).filter((v): v is number => v != null);
  const avgCpu = cpuVals.length ? cpuVals.reduce((a, b) => a + b, 0) / cpuVals.length : null;
  const memUsed = ms.reduce((a, m) => a + m.memUsed, 0);
  const memTotal = ms.reduce((a, m) => a + m.memTotal, 0);
  const diskUsed = ms.reduce((a, m) => a + m.disks.reduce((x, d) => x + d.used, 0), 0);
  const diskTotal = ms.reduce((a, m) => a + m.disks.reduce((x, d) => x + d.size, 0), 0);
  const cores = ms.reduce((a, m) => a + m.cpus, 0);
  const load = ms.length === 1 ? ` · load ${ms[0].load[0].toFixed(2)}` : ` · ${scope}`;

  // fleet-wide CPU history: average across machines per sample index
  const len = Math.max(0, ...fleet.nodes.map((n) => fleet.history[n.id]?.length ?? 0));
  const avgHist: (number | null)[] = [];
  for (let i = 0; i < len; i++) {
    const vals = fleet.nodes
      .map((n) => {
        const h = fleet.history[n.id] ?? [];
        return h[h.length - len + i]?.cpu;
      })
      .filter((v): v is number => v != null);
    avgHist.push(vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null);
  }

  return (
    <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
      <StatTile
        icon={Server}
        label="Machines online"
        value={`${online}/${fleet.nodes.length || "–"}`}
        sub={online === fleet.nodes.length ? "everything reachable" : `${fleet.nodes.length - online} unreachable`}
        footer={
          <div className="flex w-full gap-1.5">
            {[...fleet.nodes].sort((a, b) => Number(fleet.displayStatus(b.id) === "online") - Number(fleet.displayStatus(a.id) === "online")).map((n) => {
              const st = fleet.displayStatus(n.id);
              return (
                <Tooltip key={n.id} content={`${n.id} · ${st.replace("-", " ")}`}>
                  <span className={clsx("h-1.5 flex-1 rounded-full", st === "online" ? "bg-ok" : st.includes("ing") ? "bg-warn" : "bg-well-2")} />
                </Tooltip>
              );
            })}
          </div>
        }
      />
      <StatTile
        icon={Cpu}
        label="Average CPU"
        value={<span className={usageText(avgCpu)}>{pct(avgCpu)}</span>}
        sub={`${cores || "–"} cores${load}`}
        footer={
          <div className="-mx-4 -mb-3.5 h-10 w-[calc(100%+2rem)] overflow-hidden rounded-b-[12px]">
            <Sparkline values={avgHist} color="var(--color-accent)" height={40} width={240} max={Math.max(25 / 1.2, ...avgHist.map((v) => v ?? 0)) * 1.2} />
          </div>
        }
      />
      <StatTile
        icon={MemoryStick}
        label="Memory"
        value={memTotal ? pct((memUsed / memTotal) * 100) : "—"}
        sub={`${bytes(memUsed)} of ${bytes(memTotal, 0)}${online === fleet.nodes.length ? "" : ` · ${scope}`}`}
        footer={<Meter value={memTotal ? (memUsed / memTotal) * 100 : null} />}
      />
      <StatTile
        icon={HardDrive}
        label="Storage"
        value={diskTotal ? pct((diskUsed / diskTotal) * 100) : "—"}
        sub={`${bytes(diskUsed, 0)} of ${bytes(diskTotal, 0)}${online === fleet.nodes.length ? "" : ` · ${scope}`}`}
        footer={<Meter value={diskTotal ? (diskUsed / diskTotal) * 100 : null} />}
      />
    </div>
  );
}

/* ---------------- needs attention ---------------- */

interface Issue {
  key: string;
  kind: "updates" | "offline" | "failed" | "reboot" | "disk";
  title: React.ReactNode;
  detail: React.ReactNode;
  node?: FleetNode;
  tone: "accent" | "bad" | "warn";
}

/** Everything that wants a human: pending updates, unreachable machines, failed units, pending reboots, full disks. */
function useIssues(): Issue[] {
  const fleet = useFleet();
  const out: Issue[] = [];
  const withUpdates = fleet.nodes.filter((n) => (fleet.updates[n.id]?.count ?? 0) > 0);
  const pending = withUpdates.reduce((a, n) => a + (fleet.updates[n.id]?.count ?? 0), 0);
  if (pending > 0) {
    const one = withUpdates.length === 1 ? withUpdates[0] : null;
    const tool = one ? updaterLabel(one.updateOs, fleet.states[one.id]?.metrics?.pkg) : null;
    out.push({
      key: "updates",
      kind: "updates",
      tone: "accent",
      title: `${pending} update${pending === 1 ? "" : "s"} waiting`,
      detail: `on ${withUpdates.map((n) => n.id).join(", ")}${tool ? ` · ${tool}` : ""}`,
    });
  }
  for (const n of fleet.nodes) {
    const st = fleet.displayStatus(n.id);
    const s = fleet.states[n.id];
    const m = s?.metrics;
    if (st === "offline")
      out.push({
        key: `off-${n.id}`,
        kind: "offline",
        tone: "bad",
        node: n,
        title: n.id,
        detail: `Unreachable · ${s?.lastSeen ? `last seen ${ago(s.lastSeen)}` : "never reached"}`,
      });
    if (m?.failedUnits.length)
      out.push({ key: `fail-${n.id}`, kind: "failed", tone: "bad", node: n, title: n.id, detail: `${m.failedUnits.length} failed unit${m.failedUnits.length > 1 ? "s" : ""}: ${m.failedUnits.join(", ")}` });
    if (m?.rebootRequired && st === "online") out.push({ key: `reb-${n.id}`, kind: "reboot", tone: "warn", node: n, title: n.id, detail: "Needs a reboot · newer kernel installed" });
    for (const d of m?.disks ?? [])
      if (d.used / d.size > 0.85) out.push({ key: `disk-${n.id}-${d.mount}`, kind: "disk", tone: "warn", node: n, title: n.id, detail: `${d.mount} is ${pct((d.used / d.size) * 100)} full` });
  }
  return out;
}

function Attention() {
  const issues = useIssues();
  return (
    <Card
      header={
        <div className="card-header">
          <Bell size={16} className="text-fg-3" />
          <h2 className="text-[14px] font-medium text-fg">Needs attention</h2>
          {issues.length > 0 && (
            <span className="ml-auto grid h-[22px] min-w-[22px] place-items-center rounded-full bg-fg px-1.5 text-[12px] font-medium text-paper tabular">{issues.length}</span>
          )}
        </div>
      }
      wellClassName="!py-1 !px-3 min-h-[180px]"
    >
      {issues.length === 0 ? (
        <div className="flex h-full min-h-[170px] flex-col items-center justify-center gap-2 text-center">
          <CheckCircle2 size={20} className="text-ok" />
          <div className="text-[14px] font-medium text-fg">All clear</div>
          <div className="text-[13px] text-fg-3">Every machine is reachable and up to date.</div>
        </div>
      ) : (
        <div className="divide-y divide-line">
          {issues.map((i) => (
            <AttentionRow key={i.key} issue={i} />
          ))}
        </div>
      )}
    </Card>
  );
}

function AttentionRow({ issue }: { issue: Issue }) {
  const fleet = useFleet();
  const actions = useActions();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const n = issue.node;
  const run = async (fn: () => Promise<unknown> | void) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };
  const action =
    issue.kind === "updates"
      ? { label: "Review", accent: true, onClick: () => actions.update([]) }
      : issue.kind === "offline" && n
        ? n.mac
          ? { label: "Wake", onClick: () => run(() => wakeMachine(n.id)) }
          : { label: "Retry", onClick: () => run(() => fleet.probe(n.id)) }
        : issue.kind === "reboot" && n
          ? { label: "Reboot", onClick: () => actions.power(n.id, "reboot") }
          : n
            ? { label: "Open", onClick: () => router.push(`/nodes/${n.id}`) }
            : null;
  return (
    <div className="flex items-center gap-3.5 py-3">
      {issue.kind === "updates" ? (
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
          <CloudDownload size={16} />
        </span>
      ) : issue.kind === "failed" ? (
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-bad/10 text-bad">
          <AlertTriangle size={15} />
        </span>
      ) : n ? (
        <NodeIcon kind={n.kind} size={32} />
      ) : null}
      <div className="min-w-0 flex-1">
        {n ? (
          <Link href={`/nodes/${n.id}`} className="block truncate font-mono text-[13.5px] font-medium text-fg hover:underline">
            {issue.title}
          </Link>
        ) : (
          <div className="truncate text-[14px] font-medium text-fg">{issue.title}</div>
        )}
        <div className="truncate text-[12.5px] text-fg-3">{issue.detail}</div>
      </div>
      {action && (
        <button
          onClick={action.onClick}
          disabled={busy}
          className={clsx(
            "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-2 py-1 text-[14px] font-medium hover:bg-paper disabled:opacity-50 pointer-coarse:min-h-11",
            action.accent ? "text-accent" : "text-fg",
          )}
        >
          {busy && <Spinner size={13} />}
          {action.label}
        </button>
      )}
    </div>
  );
}

/* ---------------- machine card ---------------- */

function MetricColumn({ label, value, sub, percent }: { label: string; value: string; sub: React.ReactNode; percent: number | null }) {
  return (
    <div className="min-w-0 px-[18px] pt-4 pb-4 max-sm:px-3">
      <div className="text-[13px] text-fg-2">{label}</div>
      <div className={clsx("figure mt-1 text-[26px] leading-tight font-semibold text-fg max-sm:text-[24px]", usageText(percent))}>{value}</div>
      <div className="mt-1 truncate text-[13px] text-fg-3 tabular max-sm:hidden">{sub}</div>
      <Meter value={percent} className="mt-3.5" />
    </div>
  );
}

function useTicker(active: boolean) {
  const [, force] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => force((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [active]);
}

export function NodeMenu({ node, online, size = 38 }: { node: FleetNode; online: boolean; size?: number }) {
  const actions = useActions();
  const router = useRouter();
  const { copy } = useCopy();
  const sshCmd = node.sshCommand;
  return (
    <Menu
      items={[
        { label: "Open details", icon: Gauge, onSelect: () => router.push(`/nodes/${node.id}`) },
        { label: "Run command…", icon: SquareTerminal, onSelect: () => actions.run([node.id]), disabled: !online },
        ...(sshCmd ? [{ label: "Copy ssh command", icon: Copy, onSelect: () => copy(sshCmd) }] : []),
        ...(node.ips[0] ? [{ label: `Copy IP`, hint: node.ips[0].value, icon: Copy, onSelect: () => copy(node.ips[0].value) }] : []),
        {
          label: "Reboot…",
          icon: RotateCw,
          tone: "warning" as const,
          onSelect: () => actions.power(node.id, "reboot"),
          disabled: !online,
          separatorBefore: true,
        },
        { label: "Shut down…", icon: Power, tone: "danger" as const, onSelect: () => actions.power(node.id, "shutdown"), disabled: !online },
      ]}
      trigger={(p) => (
        <button
          {...p}
          aria-label={`More actions for ${node.id}`}
          className={clsx(
            "relative z-10 grid shrink-0 cursor-pointer place-items-center rounded-full border border-line bg-paper text-fg-2 hover:bg-well hover:text-fg max-sm:!size-12",
            p["aria-expanded"] && "bg-well text-fg",
          )}
          style={{ width: size, height: size }}
        >
          <MoreHorizontal size={17} />
        </button>
      )}
    />
  );
}

export function NodeCard({ node, index }: { node: FleetNode; index: number }) {
  const fleet = useFleet();
  const actions = useActions();
  const s = fleet.states[node.id];
  const m = s?.metrics;
  const st = fleet.displayStatus(node.id);
  const upd = fleet.updates[node.id];
  const online = st === "online" && !!m;
  const transitioning = st === "rebooting" || st === "shutting-down";
  useTicker(!online);

  const root = m?.disks.find((d) => d.mount === "/") ?? m?.disks[0];
  const rootPct = root ? (root.used / root.size) * 100 : null;
  const memPct = m ? (m.memUsed / m.memTotal) * 100 : null;

  return (
    <article className="card card-pad @container relative flex animate-fade-up flex-col" style={{ animationDelay: `${index * 50}ms` }}>
      <header className="flex items-start gap-3.5 px-[11px] pt-[11px] pb-[13px] max-sm:gap-3 max-sm:px-2.5">
        <NodeIcon kind={node.kind} size={44} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <Link
              href={`/nodes/${node.id}`}
              className="font-mono text-[20px] leading-7 font-medium tracking-[-0.02em] text-fg after:absolute after:inset-0 after:rounded-[20px] after:content-[''] hover:underline hover:decoration-2 hover:underline-offset-4"
            >
              {node.id}
            </Link>
            {node.local && (
              <span className="max-sm:hidden">
                <LocalBadge />
              </span>
            )}
            <ReportingBadge node={node} />
          </div>
          <div className="mt-0.5 truncate text-[14px] text-fg-3">
            {modelOf(node)} · {osOf(node, m?.osName)}
          </div>
        </div>
        <StatusPill status={st} latency={s?.latencyMs ?? null} via={s?.via} />
      </header>

      {online && m ? (
        <div className="well overflow-hidden">
          <div className="grid grid-cols-3 divide-x divide-line">
            <MetricColumn label="CPU" value={pct(m.cpu)} sub={`${m.cpus} cores · load ${m.load[0].toFixed(2)}`} percent={m.cpu} />
            <MetricColumn label="Memory" value={pct(memPct)} sub={`${bytes(m.memUsed)} of ${bytes(m.memTotal, 0)}`} percent={memPct} />
            <MetricColumn
              label={`Disk ${root?.mount ?? ""}`}
              value={pct(rootPct)}
              sub={root ? `${bytes(root.used, 0)} of ${bytes(root.size, 0)}` : "—"}
              percent={rootPct}
            />
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 border-t border-line px-[18px] py-3.5 text-[14px] text-fg-3 max-sm:gap-x-4 max-sm:px-4">
            <Tooltip content={`Booted ${new Date((s?.checkedAt ?? 0) - m.uptime * 1000).toLocaleString()}`}>
              <span className="relative z-10 flex items-center gap-1.5">
                <Clock size={15} className="max-sm:hidden" />
                up <span className="font-medium text-fg tabular">{duration(m.uptime)}</span>
              </span>
            </Tooltip>
            {m.tempC != null && (
              <span className="flex items-center gap-1.5">
                <Thermometer size={15} className="max-sm:hidden" />
                <span className={clsx("font-medium text-fg tabular", tempClass(m.tempC))}>{m.tempC.toFixed(0)}°C</span>
              </span>
            )}
            <span className="flex items-center gap-1.5 tabular">
              <ArrowDown size={15} />
              <span className="font-medium text-fg">{rate(m.rx)}</span>
            </span>
            <span className="flex items-center gap-1.5 tabular">
              <ArrowUp size={15} />
              <span className="font-medium text-fg">{rate(m.tx)}</span>
            </span>
            <span className="ml-auto flex items-center gap-1.5">
              {m.rebootRequired && (
                <Tooltip content="A newer kernel is installed than the one running">
                  <span className="relative z-10">
                    <Badge tone="warn" icon={RotateCw}>
                      reboot needed
                    </Badge>
                  </span>
                </Tooltip>
              )}
              {m.failedUnits.length > 0 && (
                <Tooltip content={m.failedUnits.join(", ")}>
                  <span className="relative z-10">
                    <Badge tone="bad" icon={AlertTriangle}>
                      {m.failedUnits.length} failed
                    </Badge>
                  </span>
                </Tooltip>
              )}
            </span>
          </div>
        </div>
      ) : (
        <div className="well flex min-h-[150px] flex-col items-center justify-center gap-2 px-4 text-center">
          {transitioning ? (
            <>
              <RotateCw size={18} className="animate-spin-slow text-warn" />
              <div className="text-[14px] font-medium text-fg">{st === "rebooting" ? "Rebooting" : "Shutting down"}…</div>
              <div className="text-[13px] text-fg-3">
                {s?.status === "offline" ? "Waiting for it to come back" : "Waiting for it to go down"} · last seen {ago(s?.lastSeen)}
              </div>
            </>
          ) : (
            <>
              <Spinner className="text-fg-3" size={18} />
              <div className="text-[13px] text-fg-3">Connecting…</div>
            </>
          )}
        </div>
      )}

      <footer className="flex items-center gap-2 px-1 pt-[9px] pb-0.5 max-sm:gap-3 max-sm:pt-3">
        <Button variant="ink" icon={Play} className="relative z-10 max-sm:hidden" disabled={!online} onClick={() => actions.run([node.id])}>
          Run command
        </Button>
        <Button variant="primary" size="lg" icon={Play} className="relative z-10 !w-auto flex-1 sm:hidden" disabled={!online} onClick={() => actions.run([node.id])}>
          Run
        </Button>
        <Button
          variant="secondary"
          icon={CloudDownload}
          count={upd?.count}
          className="relative z-10 max-sm:!h-12 max-sm:flex-1 max-sm:text-[15px]"
          disabled={!online}
          onClick={() => actions.update(node.id)}
        >
          Update
        </Button>
        <NodeMenu node={node} online={online} />
        <span className="relative z-10 ml-auto hidden items-center gap-2 pr-3 font-mono text-[13px] text-fg-3 @[520px]:flex">
          <span className="truncate">{node.local ? "ssh local" : node.sshCommand}</span>
          {s?.latencyMs != null && online && (
            <Tooltip content={s.via === "agent" ? "Round-trip time to the machine's agent" : "Round-trip time of the last metrics probe over ssh"}>
              <span className={clsx("shrink-0 tabular", latencyClass(s.latencyMs))}>· {s.latencyMs} ms</span>
            </Tooltip>
          )}
        </span>
      </footer>
    </article>
  );
}

/* ---------------- offline row ---------------- */

/** Sends a Wake-on-LAN packet and says how it went. */
export async function wakeMachine(id: string) {
  const res = await fetch(`/api/nodes/${id}/wake`, { method: "POST" });
  const body = await res.json().catch(() => ({}));
  if (res.ok) toast.success(`Wake-on-LAN sent to ${id}`, { description: "It usually takes 20–60 s to boot." });
  else toast.error("Couldn't send wake packet", { description: body.error });
}

function OfflineRow({ node }: { node: FleetNode }) {
  const fleet = useFleet();
  const { copy, copied } = useCopy();
  const [busy, setBusy] = useState<"retry" | "wake" | null>(null);
  const s = fleet.states[node.id];
  const st = fleet.displayStatus(node.id);
  const sshCmd = node.sshCommand;

  const retry = async () => {
    setBusy("retry");
    try {
      await fleet.probe(node.id);
    } finally {
      setBusy(null);
    }
  };
  const wake = async () => {
    setBusy("wake");
    try {
      await wakeMachine(node.id);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="@container">
      <div className="flex items-center gap-4 py-4 max-sm:gap-3 max-sm:py-3.5">
        <NodeIcon kind={node.kind} size={40} />
        <div className="min-w-0 flex-1 @[560px]:w-[260px] @[560px]:flex-none">
          <Link href={`/nodes/${node.id}`} className="block truncate font-mono text-[15px] font-medium text-fg hover:underline">
            {node.id}
          </Link>
          <div className="flex items-center gap-1.5 truncate text-[12.5px] text-fg-3">
            <StatusDot status={st} size={6} />
            <span className="@[560px]:hidden">
              {kindLabel(node.kind)} · {s?.lastSeen ? `last seen ${ago(s.lastSeen)}` : "never reached"}
            </span>
            <span className="hidden @[560px]:inline">
              {kindLabel(node.kind)} · {st === "powered-off" ? "powered off" : "offline"}
            </span>
          </div>
        </div>
        <div className="hidden min-w-0 flex-1 @[560px]:block">
          <div className="truncate text-[14px] text-fg-2">{st === "powered-off" ? "Shut down from this panel" : explainError(s?.error)}</div>
          {s?.error && <div className="mt-0.5 truncate font-mono text-[12.5px] text-fg-3">{s.error}</div>}
        </div>
        <div className="hidden w-[150px] shrink-0 text-[13px] text-fg-3 @[760px]:block">
          {s?.lastSeen ? (
            <Tooltip content={new Date(s.lastSeen).toLocaleString()}>
              <span>last seen {ago(s.lastSeen)}</span>
            </Tooltip>
          ) : (
            <Tooltip content="The panel hasn't reached this machine since it started watching">
              <span>watching since {fleet.startedAt ? clockTime(fleet.startedAt).slice(0, 5) : "start"}</span>
            </Tooltip>
          )}
        </div>
        <div className="flex shrink-0 items-center justify-end gap-2 @[560px]:w-[280px]">
          <Button size="sm" variant="secondary" icon={RefreshCw} loading={busy === "retry"} onClick={retry} aria-label={`Retry ${node.id}`} className="max-sm:hidden">
            Retry
          </Button>
          {node.mac ? (
            <Button size="sm" variant="secondary" icon={Zap} loading={busy === "wake"} onClick={wake} className="max-sm:h-10 max-sm:px-4 max-sm:text-[15px]">
              Wake
            </Button>
          ) : (
            <>
              <span className="sm:hidden">
                <IconButton icon={RefreshCw} label={`Retry ${node.id}`} size={40} onClick={retry} disabled={busy === "retry"} className={busy === "retry" ? "animate-spin-slow" : undefined} />
              </span>
              <Tooltip content="Wake-on-LAN needs a wired MAC address: it's detected when the machine is indexed, or set it in Edit machine">
                <span className="max-sm:hidden">
                  <Button size="sm" variant="ghost" icon={Zap} disabled>
                    Wake
                  </Button>
                </span>
              </Tooltip>
            </>
          )}
          {sshCmd && (
            <span className="max-sm:hidden">
              <IconButton icon={Copy} label={copied === sshCmd ? "Copied" : `Copy ${sshCmd}`} size={32} onClick={() => copy(sshCmd)} />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function StatusPill({ status, latency, via }: { status: string; latency: number | null; via?: string | null }) {
  const label =
    status === "online"
      ? "Online"
      : status === "offline"
        ? "Unreachable"
        : status === "rebooting"
          ? "Rebooting"
          : status === "shutting-down"
            ? "Shutting down"
            : status === "powered-off"
              ? "Powered off"
              : "Checking";
  const tone = status === "online" ? "ok" : status === "offline" || status === "powered-off" ? "bad" : status === "unknown" ? "neutral" : "warn";
  return (
    <Tooltip content={latency != null && status === "online" ? `${via === "agent" ? "agent" : "ssh"} round-trip ${latency}ms` : label}>
      <span className="relative z-10 shrink-0">
        <Badge tone={tone} className="h-6 gap-1.5 px-2.5 text-[13px]">
          <StatusDot status={status} size={7} />
          {label}
        </Badge>
      </span>
    </Tooltip>
  );
}
