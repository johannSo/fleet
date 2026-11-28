"use client";

import clsx from "clsx";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  CloudDownload,
  Container,
  Copy,
  Cpu,
  ExternalLink,
  FileText,
  Gauge,
  HardDrive,
  Info,
  ListTree,
  MoreHorizontal,
  Network,
  Pencil,
  Play,
  Power,
  Radio,
  RefreshCw,
  RotateCw,
  ScanSearch,
  ScrollText,
  Search,
  Skull,
  Square,
  TerminalSquare,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useIsMobile } from "./hooks";
import { toast } from "sonner";
import { ago, bytes, duration, explainError, pct, rate } from "@/lib/format";
import type { FleetNode, NodeDetails, ProcessRow, UnitRow } from "@/lib/types";
import { PackageList, UpdateScriptCard, updaterLabel, useActions } from "./actions";
import { AreaChart } from "./charts";
import { useFleet } from "./fleet-provider";
import { Md } from "./md";
import { NodeIcon, kindLabel } from "./node-icon";
import { api } from "./machine-editor";
import { LocalBadge, ReportingBadge, StatusPill, modelOf, osOf } from "./overview";
import { useTerminals } from "./terminal-provider";
import { Badge, Button, Card, Empty, IconButton, Menu, Meter, Segmented, Spinner, Tooltip, useCopy, usageText } from "./ui";

type Tab = "overview" | "services" | "processes" | "updates";

export function NodeView({ id }: { id: string }) {
  const fleet = useFleet();
  const node = fleet.nodes.find((n) => n.id === id);
  const [tab, setTab] = useState<Tab>("overview");

  if (!fleet.loaded) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 pt-5 sm:px-6 sm:py-7 lg:px-8">
        <div className="skeleton mb-6 h-28 rounded-[20px] opacity-50" />
        <div className="skeleton h-80 rounded-[20px] opacity-40" />
      </div>
    );
  }
  if (!node) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24">
        <Empty
          icon={Search}
          title={`No machine called “${id}”`}
          hint={
            <>
              It isn&apos;t in the inventory.{" "}
              <Link href="/" className="text-accent hover:underline">
                Back to overview
              </Link>
            </>
          }
        />
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-[1440px] px-3 pt-4 pb-10 sm:px-6 sm:pt-8 lg:px-7">
      <Hero node={node} />
      <Callouts node={node} />
      <Tabs node={node} tab={tab} setTab={setTab} />
      <div className="mt-5">
        {tab === "overview" && <OverviewTab node={node} />}
        {tab === "services" && <ServicesTab node={node} />}
        {tab === "processes" && <ProcessesTab node={node} />}
        {tab === "updates" && <UpdatesTab node={node} />}
      </div>
    </div>
  );
}

/* ---------------- hero ---------------- */

function Chip({ label, value, onCopy, copied }: { label: string; value: string; onCopy?: () => void; copied?: boolean }) {
  return (
    <Tooltip content={copied ? "Copied" : `Copy ${value}`}>
      <button
        onClick={onCopy}
        className="group inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-well px-2.5 text-[13px] transition-colors hover:bg-well-2 pointer-coarse:h-9 pointer-coarse:px-3"
      >
        <span className="text-fg-3">{label}</span>
        <span className="font-mono font-medium text-fg">{value}</span>
        {copied ? <Check size={12} className="text-ok" /> : <Copy size={12} className="hidden text-fg-3 group-hover:block" />}
      </button>
    </Tooltip>
  );
}

function Hero({ node }: { node: FleetNode }) {
  const fleet = useFleet();
  const actions = useActions();
  const { copy, copied } = useCopy();
  const s = fleet.states[node.id];
  const m = s?.metrics;
  const st = fleet.displayStatus(node.id);
  const online = st === "online";
  const upd = fleet.updates[node.id];
  const powerItems = [
    { label: "Reboot…", icon: RotateCw, tone: "warning" as const, onSelect: () => actions.power(node.id, "reboot") },
    { label: "Shut down…", icon: Power, tone: "danger" as const, onSelect: () => actions.power(node.id, "shutdown") },
  ];

  return (
    <section className="flex flex-wrap items-start gap-x-8 gap-y-4">
      <div className="flex min-w-0 flex-1 items-start gap-5">
        <div className="max-sm:hidden">
          <NodeIcon kind={node.kind} size={60} dim={!online && st !== "unknown"} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="font-mono text-[28px] leading-[1.15] font-medium tracking-[-0.04em] text-fg max-sm:hidden">{node.id}</h1>
            <StatusPill status={st} latency={s?.latencyMs ?? null} via={s?.via} />
            {node.local && <LocalBadge />}
            <ReportingBadge node={node} />
            <span className="md:hidden">
              <IconButton icon={Pencil} label="Edit machine" size={30} onClick={() => actions.editMachine(node.id)} />
            </span>
          </div>
          <p className="mt-2 text-[14px] text-fg-2 sm:truncate">
            <span className="max-sm:hidden">{kindLabel(node.kind)} · </span>
            {modelOf(node)} · {osOf(node, m?.osName)}
            {node.location && <span className="max-sm:hidden"> · {node.location}</span>}
          </p>
          <div className="rail -mr-3 mt-2.5 flex items-center gap-2 overflow-x-auto pr-6 [mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent)] sm:mr-0 sm:flex-wrap sm:overflow-visible sm:pr-0 sm:[mask-image:none]">
            {node.use && (
              <span className="mr-1 text-[14px] text-fg max-sm:hidden">
                <Md text={node.use.charAt(0).toUpperCase() + node.use.slice(1)} />
              </span>
            )}
            {node.ips.map((ip) => (
              <Chip key={ip.label + ip.value} label={ip.label} value={ip.value} onCopy={() => copy(ip.value)} copied={copied === ip.value} />
            ))}
            {node.sshCommand && (
              <Chip label="ssh" value={node.sshCommand.replace(/^ssh /, "")} onCopy={() => copy(node.sshCommand!)} copied={copied === node.sshCommand} />
            )}
          </div>
        </div>
      </div>

      {/* phone: three big buttons */}
      <div className="grid w-full grid-cols-3 gap-2 sm:hidden">
        <Button variant="primary" size="lg" icon={Play} disabled={!online} onClick={() => actions.run([node.id])}>
          Run
        </Button>
        <Button variant="secondary" size="lg" icon={CloudDownload} count={upd?.count} disabled={!online} onClick={() => actions.update(node.id)}>
          Update
        </Button>
        <Menu
          items={powerItems}
          trigger={(p) => (
            <Button {...p} variant="danger" size="lg" icon={Power} disabled={!online}>
              Power
            </Button>
          )}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2.5 max-sm:hidden">
        <Button variant="primary" icon={Play} disabled={!online} onClick={() => actions.run([node.id])}>
          Run command
        </Button>
        <Button variant="secondary" icon={CloudDownload} count={upd?.count} disabled={!online} onClick={() => actions.update(node.id)}>
          Update
        </Button>
        <div className="flex">
          <Button variant="danger" icon={RotateCw} disabled={!online} className="rounded-r-none border-r-0 pr-3" onClick={() => actions.power(node.id, "reboot")}>
            Reboot
          </Button>
          <Menu
            items={powerItems}
            trigger={(p) => (
              <button
                {...p}
                disabled={!online}
                aria-label="More power options"
                className="inline-flex h-[38px] cursor-pointer items-center rounded-r-full border border-bad/35 bg-paper pr-3 pl-2 text-bad transition-colors hover:bg-bad/6 disabled:pointer-events-none disabled:opacity-45 pointer-coarse:h-11 pointer-coarse:w-11 pointer-coarse:justify-center"
              >
                <ChevronDown size={15} />
              </button>
            )}
          />
        </div>
      </div>
    </section>
  );
}

function Callouts({ node }: { node: FleetNode }) {
  const fleet = useFleet();
  const actions = useActions();
  const s = fleet.states[node.id];
  const m = s?.metrics;
  const st = fleet.displayStatus(node.id);
  const items: React.ReactNode[] = [];

  if (st === "offline" || st === "powered-off") {
    items.push(
      <Banner
        key="off"
        tone="bad"
        icon={Power}
        title={st === "powered-off" ? "Powered off" : explainError(s?.error)}
        action={
          <Button size="sm" variant="secondary" icon={RefreshCw} onClick={() => fleet.probe(node.id)}>
            Retry
          </Button>
        }
      >
        <span className="font-mono text-[11.5px]">{s?.error}</span>
        {s?.lastSeen ? ` · last seen ${ago(s.lastSeen)}` : ""}
      </Banner>,
    );
  }
  if (st === "rebooting" || st === "shutting-down") {
    items.push(
      <Banner key="reb" tone="warn" icon={RotateCw} title={st === "rebooting" ? "Rebooting" : "Shutting down"} spin>
        {s?.status === "offline" ? "Waiting for the machine to come back online…" : "Waiting for the machine to go down…"}
      </Banner>,
    );
  }
  if (m?.rebootRequired && st === "online") {
    items.push(
      <Banner
        key="rr"
        tone="warn"
        icon={RotateCw}
        title="Reboot required"
        action={
          <Button size="sm" variant="danger" icon={RotateCw} onClick={() => actions.power(node.id, "reboot")}>
            Reboot now
          </Button>
        }
      >
        A newer kernel is installed than the one running (<span className="font-mono">{m.kernel}</span>).
      </Banner>,
    );
  }
  if (m && m.failedUnits.length > 0) {
    items.push(
      <Banner key="fail" tone="bad" icon={AlertTriangle} title={`${m.failedUnits.length} failed unit${m.failedUnits.length > 1 ? "s" : ""}`}>
        <span className="font-mono">{m.failedUnits.join(", ")}</span>
      </Banner>,
    );
  }
  if (!items.length) return null;
  return <div className="mt-3 space-y-2">{items}</div>;
}

function Banner({
  tone,
  icon: Icon,
  title,
  children,
  action,
  spin,
}: {
  tone: "bad" | "warn" | "accent";
  icon: typeof Info;
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  spin?: boolean;
}) {
  const icon = { bad: "bg-bad/10 text-bad", warn: "bg-warn/12 text-warn", accent: "bg-accent-soft text-accent" }[tone];
  return (
    <div className="card flex items-center gap-3 px-3 py-2.5">
      <span className={clsx("grid size-8 shrink-0 place-items-center rounded-full", icon)}>
        <Icon size={15} className={clsx(spin && "animate-spin-slow")} />
      </span>
      <div className="min-w-0 flex-1 text-[13px] leading-relaxed text-fg-3">
        <span className="mr-2 font-medium text-fg">{title}</span>
        {children}
      </div>
      {action}
    </div>
  );
}

function Tabs({ node, tab, setTab }: { node: FleetNode; tab: Tab; setTab: (t: Tab) => void }) {
  const fleet = useFleet();
  const upd = fleet.updates[node.id];
  const failed = fleet.states[node.id]?.metrics?.failedUnits.length ?? 0;
  return (
    <div className="mt-7 max-sm:mt-5">
      <Segmented
        label="Machine"
        value={tab}
        onChange={setTab}
        className="max-sm:flex max-sm:w-full [&>button]:max-sm:flex-1"
        items={[
          { id: "overview", label: "Overview" },
          {
            id: "services",
            label: "Services",
            badge: failed ? <span className="rounded-full bg-bad/10 px-1.5 text-[12px] font-medium text-bad tabular">{failed}</span> : null,
          },
          { id: "processes", label: <><span className="sm:hidden">Procs</span><span className="max-sm:hidden">Processes</span></> },
          {
            id: "updates",
            label: "Updates",
            badge: upd && upd.count > 0 ? <span className="rounded-full bg-accent-soft px-1.5 text-[12px] font-medium text-accent tabular">{upd.count}</span> : null,
          },
        ]}
      />
    </div>
  );
}

/* ---------------- overview tab ---------------- */

function Panel({
  title,
  icon,
  right,
  children,
  className,
  flush,
  plain,
  phoneHeader = true,
}: {
  phoneHeader?: boolean;
  title: string;
  icon?: typeof Info;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  flush?: boolean;
  plain?: boolean;
}) {
  return (
    <Card
      title={title}
      icon={icon}
      right={right}
      className={clsx(!phoneHeader && "max-md:[&>.card-header]:hidden", className)}
      inset={plain ? "plain" : "well"}
      wellClassName={flush ? "!p-0 overflow-hidden" : undefined}
    >
      {children}
    </Card>
  );
}

function Legend({ items }: { items: { label: string; color: string; value: string }[] }) {
  return (
    <div className="flex items-center gap-4">
      {items.map((i) => (
        <span key={i.label} className="flex items-center gap-1.5 text-[13px] text-fg-3">
          {items.length > 1 && <span className="h-0.5 w-2.5 rounded-full" style={{ background: i.color }} />}
          {i.label}
          <span className="font-mono font-medium text-fg tabular">{i.value}</span>
        </span>
      ))}
    </div>
  );
}

function VitalRow({ label, value, sub, percent }: { label: string; value: React.ReactNode; sub?: React.ReactNode; percent?: number | null }) {
  return (
    <div className="py-3.5 first:pt-1 last:pb-1">
      <div className="flex items-baseline gap-2 text-[13px]">
        <span className="font-medium text-fg">{label}</span>
        {sub && <span className="truncate text-[12px] text-fg-3">{sub}</span>}
        <span className={clsx("ml-auto shrink-0 font-mono text-fg tabular", typeof percent === "number" && usageText(percent))}>{value}</span>
      </div>
      {percent !== undefined && <Meter value={percent} className="mt-2.5" />}
    </div>
  );
}

function KeyValueRow({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline gap-4 border-line py-3 not-last:border-b">
      <dt className="shrink-0 text-[13px] text-fg-3">{k}</dt>
      <dd className="min-w-0 flex-1 text-right font-mono text-[13px] break-words whitespace-pre-line text-fg">{children}</dd>
    </div>
  );
}

function bootedAt(ts: number, now: number): string {
  const d = new Date(ts);
  const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
  if (new Date(now).toDateString() === d.toDateString()) return `${time} today`;
  return `${d.toLocaleDateString([], { day: "numeric", month: "short" })}, ${time}`;
}

function OverviewTab({ node }: { node: FleetNode }) {
  const fleet = useFleet();
  const phone = useIsMobile();
  const s = fleet.states[node.id];
  const m = s?.metrics;
  const hist = fleet.history[node.id] ?? [];
  const times = hist.map((h) => h.at);

  if (!m || !s) {
    return (
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Card inset="well">
          <Empty icon={Gauge} title="No live data" hint="Metrics appear here once the machine answers over ssh or its agent reports." />
        </Card>
        <div className="space-y-5">
          <FleetInfo node={node} />
          <AgentPanel node={node} />
        </div>
      </div>
    );
  }
  const memPct = (m.memUsed / m.memTotal) * 100;
  const swapPct = m.swapTotal ? (m.swapUsed / m.swapTotal) * 100 : null;
  const loadPct = (m.load[0] / m.cpus) * 100;
  const fullDisks = m.disks.filter((d) => d.used / d.size > 0.85).length;
  const health = m.failedUnits.length ? "bad" : m.rebootRequired || fullDisks ? "warn" : "ok";
  const ACCENT_LINE = "var(--color-accent)";
  const INK_LINE = "var(--color-fg)";

  return (
    <div className="grid grid-cols-1 items-start gap-5 max-sm:gap-3 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-5 max-sm:space-y-3">
        <Panel title="CPU" right={<Legend items={[{ label: "usage", color: ACCENT_LINE, value: pct(m.cpu, 1) }]} />}>
          <AreaChart series={[{ label: "CPU", color: ACCENT_LINE, values: hist.map((h) => h.cpu) }]} times={times} max={100} format={(v) => `${v.toFixed(0)}%`} height={phone ? 120 : 232} />
        </Panel>
        <div className="grid grid-cols-1 gap-5 max-sm:gap-3 md:grid-cols-2">
          <Panel title="Memory" right={<Legend items={[{ label: "used", color: INK_LINE, value: pct(memPct, 1) }]} />}>
            <AreaChart series={[{ label: "Memory", color: INK_LINE, values: hist.map((h) => h.mem) }]} times={times} max={100} format={(v) => `${v.toFixed(0)}%`} height={phone ? 100 : 196} />
          </Panel>
          <Panel
            title="Network"
            right={
              <Legend
                items={[
                  { label: "in", color: ACCENT_LINE, value: rate(m.rx) },
                  { label: "out", color: INK_LINE, value: rate(m.tx) },
                ]}
              />
            }
          >
            <AreaChart
              series={[
                { label: "In", color: ACCENT_LINE, values: hist.map((h) => h.rx), fill: false },
                { label: "Out", color: INK_LINE, values: hist.map((h) => h.tx), fill: false },
              ]}
              times={times}
              format={(v) => rate(v)}
              height={phone ? 100 : 196}
            />
          </Panel>
        </div>
        <Panel title="Storage" icon={HardDrive}>
          <div className="space-y-4 py-1">
            {m.disks.map((d) => {
              const p = (d.used / d.size) * 100;
              return (
                <div key={d.mount}>
                  <div className="mb-2 flex items-baseline gap-2 text-[13px]">
                    <span className="font-mono font-medium text-fg">{d.mount}</span>
                    <span className="text-[12px] text-fg-3">{d.fstype}</span>
                    <span className="ml-auto font-mono text-fg-3 tabular max-sm:hidden">
                      {bytes(d.used)} / {bytes(d.size)} · {bytes(d.size - d.used)} free
                    </span>
                    <span className={clsx("w-12 text-right font-mono font-medium text-fg tabular max-sm:ml-auto", usageText(p))}>{pct(p)}</span>
                  </div>
                  <Meter value={p} />
                  <div className="mt-1.5 text-[12px] text-fg-3 tabular sm:hidden">
                    {bytes(d.used)} of {bytes(d.size)} · {bytes(d.size - d.used)} free
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      </div>

      <div className="space-y-5 max-sm:space-y-3">
        <Panel
          title="Vitals"
          right={
            <Badge tone={health}>{health === "bad" ? `${m.failedUnits.length} failed` : health === "warn" ? (m.rebootRequired ? "Reboot pending" : "Disk full") : "Healthy"}</Badge>
          }
        >
          <div className="divide-y divide-line">
            <VitalRow label="Load" sub={`${m.cpus} cores`} value={m.load.map((l) => l.toFixed(2)).join(" · ")} percent={loadPct} />
            <VitalRow label="Memory" sub={`${bytes(m.memUsed)} of ${bytes(m.memTotal, 0)}`} value={pct(memPct, 1)} percent={memPct} />
            {swapPct == null ? (
              <VitalRow label="Swap" value="off" />
            ) : (
              <VitalRow label="Swap" sub={`${bytes(m.swapUsed)} of ${bytes(m.swapTotal, 0)}`} value={pct(swapPct, 1)} percent={swapPct} />
            )}
            {m.tempC != null && (
              <VitalRow label="Temperature" sub="hottest sensor" value={<span className={m.tempC > 80 ? "text-bad" : m.tempC > 65 ? "text-warn" : undefined}>{m.tempC.toFixed(0)}°C</span>} />
            )}
            <VitalRow label="Uptime" sub={`since ${bootedAt(s.checkedAt - m.uptime * 1000, s.checkedAt)}`} value={duration(m.uptime)} />
            <VitalRow
              label={s.via === "agent" ? "Agent round-trip" : "ssh round-trip"}
              value={<span className={(s.latencyMs ?? 0) > 300 ? "text-warn" : undefined}>{node.local ? "local" : `${s.latencyMs ?? "—"} ms`}</span>}
            />
            <VitalRow
              label="Health"
              sub={`${m.failedUnits.length} failed units · ${fullDisks ? `${fullDisks} full disk${fullDisks > 1 ? "s" : ""} · ` : ""}${m.rebootRequired ? "reboot pending" : "kernel current"}`}
              value={
                m.failedUnits.length ? (
                  <span className="text-bad">{m.failedUnits.length} failed</span>
                ) : m.rebootRequired ? (
                  <span className="text-warn">reboot pending</span>
                ) : (
                  <span className="text-ok">ok</span>
                )
              }
            />
          </div>
        </Panel>
        <Panel title="System" plain>
          <dl>
            {[
              ["Hostname", m.hostname],
              ["OS", m.osName],
              ["Kernel", m.kernel],
              ["Arch", m.arch],
              ["CPU", m.cpuModel.replace(/\s+/g, " ").replace(/\(R\)|\(TM\)|CPU /g, "")],
              ["Processes", String(m.procs)],
              ["Updater", updaterLabel(node.updateOs, m.pkg) ?? "OS unknown"],
              ["Addresses", m.addrs.map((x) => `${x.addr}  ${x.iface}`).join("\n")],
            ].map(([k, v]) => (
              <KeyValueRow key={k} k={k}>
                {v || "—"}
              </KeyValueRow>
            ))}
          </dl>
        </Panel>
        <FleetInfo node={node} />
        <AgentPanel node={node} />
      </div>
    </div>
  );
}

/** Indexed hardware and the operator's notes; shown whether or not the machine is online. */
function FleetInfo({ node }: { node: FleetNode }) {
  const actions = useActions();
  const fleet = useFleet();
  const [busy, setBusy] = useState(false);
  const reindex = async () => {
    setBusy(true);
    try {
      const n = await api<FleetNode>("POST", `/api/machines/${encodeURIComponent(node.id)}/index`);
      fleet.refresh();
      if (n.indexError) toast.error(`Couldn't index ${node.id}`, { description: `${explainError(n.indexError)}\n${n.indexError}` });
      else toast.success(`Indexed ${node.id}`, { description: n.model || undefined });
    } catch (err) {
      toast.error("Couldn't index it", { description: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };
  const hw = node.hardware;
  return (
    <>
      <Panel
        title="Hardware"
        icon={Cpu}
        right={
          <span className="flex items-center gap-1.5 text-[11px] text-fg-3">
            {busy ? "indexing…" : node.indexedAt ? <Tooltip content={new Date(node.indexedAt).toLocaleString()}><span>indexed {ago(node.indexedAt)}</span></Tooltip> : node.imported.length ? "from fleet.toml" : "not indexed"}
            <IconButton icon={busy ? RefreshCw : ScanSearch} label="Re-index now" size={24} onClick={reindex} disabled={busy || (node.unreachable && !fleet.agents[node.id]?.connected)} className={busy ? "animate-spin-slow" : undefined} />
          </span>
        }
      >
        {node.specs.length > 0 ? (
          <dl className="space-y-2.5 text-[12.5px]">
            {node.specs.map((sp) => (
              <div key={sp.label} className="flex gap-3">
                <dt className="w-[76px] shrink-0 text-fg-3">{sp.label}</dt>
                <dd className="min-w-0 flex-1 space-y-1 leading-relaxed break-words text-fg-2">
                  {sp.values.map((v, i) => (
                    <div key={i}>
                      <Md text={v} />
                    </div>
                  ))}
                </dd>
              </div>
            ))}
            {node.mac && (
              <div className="flex gap-3">
                <dt className="w-[76px] shrink-0 text-fg-3">Wake MAC</dt>
                <dd className="min-w-0 flex-1 font-mono text-[12px] text-fg-2">
                  {node.mac} <span className="font-sans text-[11px] text-fg-3">{node.macSource === "detected" ? "detected" : "set by hand"}</span>
                </dd>
              </div>
            )}
          </dl>
        ) : (
          <p className="text-[12.5px] leading-relaxed text-fg-3">
            {node.unreachable ? "Add a host in Edit machine and the panel indexes the hardware over ssh." : "Indexed automatically the next time the panel reaches it."}
          </p>
        )}
        {!hw && node.imported.length > 0 && (
          <p className="mt-3 text-[11.5px] leading-relaxed text-fg-3">Carried over from the old fleet.toml until the first index replaces it.</p>
        )}
        {node.indexError && (
          <p className="mt-3 flex gap-1.5 text-[11.5px] leading-relaxed text-warn">
            <AlertTriangle size={12} className="mt-0.5 shrink-0" />
            <span>
              Last index failed: {explainError(node.indexError)}. <span className="font-mono text-fg-3">{node.indexError}</span>
            </span>
          </p>
        )}
      </Panel>
      <Panel
        title="Notes"
        icon={FileText}
        right={<IconButton icon={Pencil} label="Edit notes" size={24} onClick={() => actions.editMachine(node.id, "notes")} />}
      >
        {node.notes ? (
          <div className="space-y-2 text-[12.5px] leading-relaxed text-fg-3">
            {node.notes.split(/\n{2,}/).map((para, i) => (
              <p key={i} className="whitespace-pre-line">
                <Md text={para} />
              </p>
            ))}
          </div>
        ) : (
          <button onClick={() => actions.editMachine(node.id, "notes")} className="cursor-pointer text-[12.5px] text-fg-3 hover:text-fg-2">
            No notes yet. Add gotchas, history, how it&apos;s set up…
          </button>
        )}
      </Panel>
    </>
  );
}

/** fleet-agent on this machine: how it reports, and installing, re-keying or removing the agent. */
function AgentPanel({ node }: { node: FleetNode }) {
  const fleet = useFleet();
  const term = useTerminals();
  const { copy, copied } = useCopy();
  const a = fleet.agents[node.id];
  const [cmd, setCmd] = useState<{ command: string; expiresAt: number } | null>(null);
  const [busy, setBusy] = useState(false);

  if (node.local) {
    return (
      <Panel title="Agent" icon={Radio}>
        <p className="text-[12.5px] leading-relaxed text-fg-3">The panel runs on this machine and reads its metrics directly; it needs no agent.</p>
      </Panel>
    );
  }

  const viaSsh = !!node.sshTarget;
  const open = (op: "install" | "token" | "remove") => term.open({ node: node.id, action: "agent", params: { op } });
  const makeCommand = async () => {
    setBusy(true);
    try {
      setCmd(await api<{ command: string; expiresAt: number }>("POST", `/api/agents/${encodeURIComponent(node.id)}/command`));
    } catch (err) {
      toast.error("Couldn't make an install command", { description: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };
  const revoke = async () => {
    try {
      await api("DELETE", `/api/agents/${encodeURIComponent(node.id)}`);
      fleet.refresh();
      toast.success(`Revoked ${node.id}'s agent token`, { description: "Uninstall it on the machine itself with ~/.local/bin/fleet-agent uninstall" });
    } catch (err) {
      toast.error("Couldn't revoke the token", { description: (err as Error).message });
    }
  };

  const status = !a?.installed && !a?.connected ? "not installed" : a.connected ? `connected ${ago(a.since)}` : a.since ? `not connected · last seen ${ago(a.since)}` : "never connected";
  const rows: [string, React.ReactNode][] = a?.installed || a?.connected
    ? [
        ["Version", a.version ? <span className="font-mono text-[12px]">{a.version}{a.build && <span className="text-fg-3"> · {a.build.slice(0, 7)}</span>}</span> : "—"],
        ["Arch", a.arch ? <span className="font-mono text-[12px]">{a.arch}</span> : "—"],
      ]
    : [];

  return (
    <Panel
      title="Agent"
      icon={Radio}
      right={<span className={clsx("text-[11px]", a?.connected ? "text-fg-2" : a?.installed ? "text-warn" : "text-fg-3")}>{status}</span>}
    >
      {rows.length > 0 && (
        <dl className="mb-3 space-y-2.5 text-[12.5px]">
          {rows.map(([k, v]) => (
            <div key={k} className="flex gap-3">
              <dt className="w-[76px] shrink-0 text-fg-3">{k}</dt>
              <dd className="min-w-0 flex-1 text-fg-2">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {a?.outdated && (
        <p className="mb-3 flex gap-1.5 text-[11.5px] leading-relaxed text-warn">
          <AlertTriangle size={12} className="mt-0.5 shrink-0" />
          <span>
            {a.updateError ? (
              <>
                Out of date and couldn&apos;t update itself: <span className="font-mono text-fg-3">{a.updateError}</span>. Reinstall to fix it.
              </>
            ) : a.connected ? (
              "Out of date; it updates itself in a moment."
            ) : (
              "Out of date; it updates itself when it next connects."
            )}
          </span>
        </p>
      )}
      <p className="text-[12px] leading-relaxed text-fg-3">
        {a?.installed || a?.connected
          ? a?.connected
            ? "Pushes this machine's metrics to the panel, so the panel doesn't ssh in every few seconds. Terminals, actions and the AI still use ssh."
            : "Not connected: the panel probes over ssh until it's back."
          : "fleet-agent pushes this machine's metrics to the panel instead of the panel polling it over ssh. Report-only: it accepts no commands and listens on no port."}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {viaSsh && (
          <Button size="sm" variant="secondary" icon={Radio} onClick={() => open("install")}>
            {a?.installed ? "Reinstall" : "Install agent"}
          </Button>
        )}
        <Button size="sm" variant="ghost" icon={TerminalSquare} loading={busy} onClick={makeCommand}>
          Install command
        </Button>
        {a?.installed && (
          <Menu
            items={[
              ...(viaSsh ? [{ label: "New token", icon: RotateCw, tone: "warning" as const, hint: "Cuts off the old one", onSelect: () => open("token") }] : []),
              viaSsh
                ? { label: "Remove agent", icon: X, tone: "danger" as const, hint: "Stops it and deletes it there", onSelect: () => open("remove") }
                : { label: "Revoke token", icon: X, tone: "danger" as const, hint: "It can no longer report", onSelect: revoke },
            ]}
            trigger={(p) => <IconButton {...p} icon={MoreHorizontal} label="More agent actions" size={30} />}
          />
        )}
      </div>
      {cmd && (
        <div className="mt-3 rounded-[13px] border border-line bg-paper p-2.5">
          <div className="flex items-start gap-2">
            <code className="min-w-0 flex-1 font-mono text-[11.5px] break-all text-fg-2">{cmd.command}</code>
            <IconButton icon={copied === cmd.command ? Check : Copy} label="Copy" size={24} onClick={() => copy(cmd.command)} />
          </div>
          <p className="mt-1.5 text-[11px] text-fg-3">Run it on {node.id} as the user the agent should run as. Works once, until {new Date(cmd.expiresAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.</p>
        </div>
      )}
    </Panel>
  );
}

/* ---------------- details (services + processes) ---------------- */

function useDetails(node: FleetNode, intervalMs: number, paused = false) {
  const [data, setData] = useState<NodeDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [at, setAt] = useState<number | null>(null);
  const pausedRef = useRef(paused);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/nodes/${node.id}/details`, { cache: "no-store" });
      if (res.ok) {
        setData(await res.json());
        setAt(Date.now());
      }
    } finally {
      setLoading(false);
    }
  }, [node.id]);
  useEffect(() => {
    const first = setTimeout(load, 0);
    const t = setInterval(() => {
      if (!document.hidden && !pausedRef.current) load();
    }, intervalMs);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [load, intervalMs]);
  return { data, loading, at, reload: load };
}

function Th({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <th className={clsx("h-9 px-3 text-left text-[11px] font-medium tracking-wide whitespace-nowrap text-fg-3 uppercase", className)}>{children}</th>;
}

function lanIp(node: FleetNode) {
  return node.ips.find((i) => /^(192\.168|10\.|172\.)/.test(i.value))?.value ?? node.ips[0]?.value;
}

/** "0.0.0.0:4433->4433/tcp, [::]:4433->4433/tcp" → [{ port: 4433, pub: true }] */
function parsePorts(ports: string) {
  const out = new Map<number, boolean>();
  for (const m of ports.matchAll(/([\d.:[\]]+):(\d+)->\d+\/tcp/g)) {
    const pub = !/^127\.|^\[::1\]/.test(m[1]);
    out.set(Number(m[2]), (out.get(Number(m[2])) ?? false) || pub);
  }
  return [...out.entries()].map(([port, pub]) => ({ port, pub }));
}

function ServicesTab({ node }: { node: FleetNode }) {
  const { data, reload } = useDetails(node, 15_000);
  const term = useTerminals();
  const [q, setQ] = useState("");
  const [scope, setScope] = useState<"all" | "system" | "user">("all");
  const ip = lanIp(node);

  const units = useMemo(() => {
    const list = (data?.units ?? []).filter(
      (u) => (scope === "all" || u.scope === scope) && (!q || `${u.unit} ${u.description}`.toLowerCase().includes(q.toLowerCase())),
    );
    return list.sort((a, b) => Number(b.active === "failed") - Number(a.active === "failed") || a.unit.localeCompare(b.unit));
  }, [data, q, scope]);

  const unitAction = (u: UnitRow, op: string) => term.open({ node: node.id, action: "unit", params: { unit: u.unit, scope: u.scope, op } });
  const unitLogs = (u: UnitRow) => term.open({ node: node.id, action: "logs", params: { unit: u.unit, scope: u.scope } });

  return (
    <div className="space-y-4">
      <Panel title="Containers" icon={Container} flush right={data?.dockerAccess === "sudo" ? <span className="text-[11px] text-fg-3">via sudo</span> : null}>
        {!data ? (
          <div className="space-y-2 p-4">
            <div className="skeleton h-8 rounded" />
            <div className="skeleton h-8 rounded opacity-60" />
          </div>
        ) : data.dockerAccess === "none" ? (
          <Empty icon={Container} title="Docker isn't installed" />
        ) : data.dockerAccess === "denied" ? (
          <Empty icon={Container} title="Can't reach the Docker daemon" hint="The ssh user isn't in the docker group and passwordless sudo isn't available — or the daemon is stopped." />
        ) : data.containers.length === 0 ? (
          <Empty icon={Container} title="No containers" />
        ) : (
          <>
          <div className="divide-y divide-line md:hidden">
            {data.containers.map((c) => {
              const up = c.state === "running";
              const health = c.status.match(/\((healthy|unhealthy|health: starting)\)/)?.[1];
              return (
                <div key={c.id} className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate font-mono text-[14px] font-medium text-fg">{c.name}</span>
                    <Badge tone={up ? "ok" : c.state === "exited" ? "bad" : "warn"}>{c.state}</Badge>
                    {health && <Badge tone={health === "healthy" ? "neutral" : health === "unhealthy" ? "bad" : "warn"}>{health.replace("health: ", "")}</Badge>}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[11.5px] text-fg-3">{c.image}</div>
                  <div className="mt-2 flex items-center gap-1.5">
                    {parsePorts(c.ports).map((p) =>
                      p.pub && ip ? (
                        <a key={p.port} href={`http://${ip}:${p.port}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-7 items-center gap-1 rounded-md bg-accent/10 px-2 font-mono text-[12px] text-accent">
                          :{p.port} <ExternalLink size={11} />
                        </a>
                      ) : (
                        <span key={p.port} className="inline-flex h-7 items-center rounded-md bg-well px-2 font-mono text-[12px] text-fg-3">
                          :{p.port}
                        </span>
                      ),
                    )}
                    <div className="ml-auto flex gap-1">
                      {up ? (
                        <>
                          <IconButton icon={RotateCw} label={`Restart ${c.name}`} onClick={() => term.open({ node: node.id, action: "container", params: { name: c.name, op: "restart" } })} />
                          <IconButton icon={Square} label={`Stop ${c.name}`} tone="danger" onClick={() => term.open({ node: node.id, action: "container", params: { name: c.name, op: "stop" } })} />
                        </>
                      ) : (
                        <IconButton icon={Play} label={`Start ${c.name}`} onClick={() => term.open({ node: node.id, action: "container", params: { name: c.name, op: "start" } })} />
                      )}
                      <IconButton icon={ScrollText} label="Follow logs" onClick={() => term.open({ node: node.id, action: "logs", params: { container: c.name } })} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="overflow-x-auto max-md:hidden">
            <table className="w-full text-[12.5px]">
              <thead className="border-b border-line">
                <tr>
                  <Th className="pl-4">Container</Th>
                  <Th>State</Th>
                  <Th>Ports</Th>
                  <Th>Image</Th>
                  <Th className="pr-4 text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {data.containers.map((c) => {
                  const up = c.state === "running";
                  const health = c.status.match(/\((healthy|unhealthy|health: starting)\)/)?.[1];
                  const ports = parsePorts(c.ports);
                  return (
                    <tr key={c.id} className="border-b border-line last:border-0 hover:bg-well">
                      <td className="py-2 pr-3 pl-4 font-mono font-medium whitespace-nowrap text-fg">{c.name}</td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Badge tone={up ? "ok" : c.state === "exited" ? "bad" : "warn"}>{c.state}</Badge>
                          {health && <Badge tone={health === "healthy" ? "neutral" : health === "unhealthy" ? "bad" : "warn"}>{health.replace("health: ", "")}</Badge>}
                          <span className="text-[11px] text-fg-3">{c.status.replace(/\s*\(.*\)/, "")}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <div className="flex gap-1">
                          {ports.map((p) =>
                            p.pub && ip ? (
                              <a
                                key={p.port}
                                href={`http://${ip}:${p.port}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex h-5 items-center gap-1 rounded bg-accent/10 px-1.5 font-mono text-[11px] text-accent hover:bg-accent/20"
                              >
                                :{p.port}
                                <ExternalLink size={10} />
                              </a>
                            ) : (
                              <span key={p.port} className="inline-flex h-5 items-center rounded bg-well px-1.5 font-mono text-[11px] text-fg-3">
                                :{p.port}
                              </span>
                            ),
                          )}
                          {ports.length === 0 && <span className="text-fg-3">—</span>}
                        </div>
                      </td>
                      <td className="w-full max-w-0 truncate px-3 py-2 font-mono text-[11.5px] text-fg-3" title={c.image}>
                        {c.image}
                      </td>
                      <td className="py-1.5 pr-3 pl-3">
                        <div className="flex justify-end gap-0.5">
                          {up ? (
                            <>
                              <IconButton icon={RotateCw} label={`Restart ${c.name}`} onClick={() => term.open({ node: node.id, action: "container", params: { name: c.name, op: "restart" } })} />
                              <IconButton icon={Square} label={`Stop ${c.name}`} tone="danger" onClick={() => term.open({ node: node.id, action: "container", params: { name: c.name, op: "stop" } })} />
                            </>
                          ) : (
                            <IconButton icon={Play} label={`Start ${c.name}`} onClick={() => term.open({ node: node.id, action: "container", params: { name: c.name, op: "start" } })} />
                          )}
                          <IconButton icon={ScrollText} label="Follow logs" onClick={() => term.open({ node: node.id, action: "logs", params: { container: c.name } })} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </Panel>

      <Panel
        title={
          data && data.units.some((u) => u.active === "failed")
            ? `systemd services · ${data.units.filter((u) => u.active === "failed").length} failed`
            : "systemd services"
        }
        icon={ListTree}
        flush
        right={
          <div className="flex items-center gap-2">
            <div className="flex rounded-md bg-well p-0.5 ring-1 ring-line">
              {(["all", "system", "user"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setScope(s)}
                  className={clsx("h-6 cursor-pointer rounded px-2 text-[11.5px] capitalize", scope === s ? "bg-well-2 text-fg" : "text-fg-3 hover:text-fg-2")}
                >
                  {s}
                </button>
              ))}
            </div>
            <SearchBox value={q} onChange={setQ} placeholder="Filter units…" />
            <IconButton icon={RefreshCw} label="Refresh" onClick={reload} />
          </div>
        }
      >
        {!data ? (
          <div className="space-y-2 p-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="skeleton h-7 rounded" style={{ opacity: 1 - i * 0.2 }} />
            ))}
          </div>
        ) : units.length === 0 ? (
          <Empty icon={ListTree} title={q ? `Nothing matches “${q}”` : "No running services"} />
        ) : (
          <>
          <div className="max-h-[560px] divide-y divide-line overflow-auto overscroll-contain md:hidden">
            {units.map((u) => (
              <div key={`${u.scope}:${u.unit}`} className="flex items-center gap-3 py-2.5 pr-2 pl-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-mono text-[13px] text-fg">{u.unit.replace(/\.service$/, "")}</span>
                    {u.scope === "user" && <span className="text-[11px] text-fg-2">user</span>}
                  </div>
                  <div className="truncate text-[12px] text-fg-3">{u.description}</div>
                </div>
                <Badge tone={u.active === "failed" ? "bad" : u.sub === "running" ? "ok" : "neutral"}>{u.active === "failed" ? "failed" : u.sub}</Badge>
                <Menu
                  items={[
                    { label: "Restart", icon: RotateCw, onSelect: () => unitAction(u, "restart") },
                    { label: "Follow logs", icon: ScrollText, onSelect: () => unitLogs(u) },
                    { label: "Status", icon: Info, onSelect: () => unitAction(u, "status") },
                    { label: "Stop", icon: Square, tone: "danger", onSelect: () => unitAction(u, "stop"), separatorBefore: true },
                  ]}
                  trigger={(tp) => (
                    <button {...tp} aria-label={`Actions for ${u.unit}`} className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-fg-3 active:bg-well-2">
                      <MoreHorizontal size={18} />
                    </button>
                  )}
                />
              </div>
            ))}
          </div>
          <div className="max-h-[560px] overflow-auto max-md:hidden">
            <table className="w-full text-[12.5px]">
              <thead className="sticky top-0 z-10 border-b border-line bg-paper">
                <tr>
                  <Th className="pl-4">Unit</Th>
                  <Th>Scope</Th>
                  <Th>State</Th>
                  <Th>Description</Th>
                  <Th className="pr-4 text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {units.map((u) => (
                  <tr key={`${u.scope}:${u.unit}`} className="group border-b border-line last:border-0 hover:bg-well">
                    <td className="py-1.5 pr-3 pl-4 font-mono text-[12px] whitespace-nowrap text-fg">{u.unit.replace(/\.service$/, "")}</td>
                    <td className="px-3 py-1.5">
                      <span className={clsx("text-[11.5px]", u.scope === "user" ? "text-fg-2" : "text-fg-3")}>{u.scope}</span>
                    </td>
                    <td className="px-3 py-1.5 whitespace-nowrap">
                      <Badge tone={u.active === "failed" ? "bad" : u.sub === "running" ? "ok" : "neutral"}>{u.active === "failed" ? "failed" : u.sub}</Badge>
                    </td>
                    <td className="max-w-[420px] truncate px-3 py-1.5 text-fg-3">{u.description}</td>
                    <td className="py-1 pr-3 pl-3">
                      <div className="flex justify-end gap-0.5">
                        <IconButton icon={RotateCw} label={u.scope === "system" ? "Restart (sudo)" : "Restart"} size={26} onClick={() => unitAction(u, "restart")} />
                        <IconButton icon={Square} label="Stop" tone="danger" size={26} onClick={() => unitAction(u, "stop")} />
                        <IconButton icon={Info} label="Status" size={26} onClick={() => unitAction(u, "status")} />
                        <IconButton icon={ScrollText} label="Follow logs" size={26} onClick={() => unitLogs(u)} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </Panel>

      {data && data.listening.length > 0 && (
        <Panel title="Listening ports" icon={Network} right={<span className="text-[12px] text-fg-3">filled: reachable from the network · outlined: localhost only</span>}>
          <div className="flex flex-wrap gap-1.5">
            {data.listening.map((l) => {
              const local = /^(127\.|::1)/.test(l.addr);
              return (
                <Tooltip key={`${l.proto}${l.addr}${l.port}${l.process}`} content={`${l.proto.toUpperCase()} ${l.addr}:${l.port}`}>
                  <span
                    className={clsx(
                      "inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5 font-mono text-[12px]",
                      local ? "border-line-strong text-fg-3" : "border-transparent bg-paper text-fg shadow-[0_1px_2px_var(--color-bevel-shade)]",
                    )}
                  >
                    {l.port}
                    <span className={local ? "text-fg-3" : "text-fg-3"}>{l.process || "?"}</span>
                  </span>
                </Tooltip>
              );
            })}
          </div>
        </Panel>
      )}
    </div>
  );
}

function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative">
      <Search size={12} className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-fg-3" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-7 w-44 rounded-md border border-line bg-well pr-6 pl-6.5 text-[12px] text-fg transition-colors placeholder:text-fg-3 focus:border-accent/50 pointer-coarse:h-9 max-sm:w-36"
      />
      {value && (
        <button onClick={() => onChange("")} className="absolute top-1/2 right-1.5 -translate-y-1/2 cursor-pointer text-fg-3 hover:text-fg" aria-label="Clear filter">
          <X size={12} />
        </button>
      )}
    </div>
  );
}

function splitCommand(cmd: string): { prog: string; args: string } {
  const [first, ...rest] = cmd.split(" ");
  const prog = first.split("/").pop() || first;
  return { prog, args: rest.join(" ") };
}

type SortKey = "cpu" | "mem";

function SortTh({ k, sort, setSort, children, className }: { k: SortKey; sort: SortKey; setSort: (k: SortKey) => void; children: React.ReactNode; className?: string }) {
  return (
    <th className={clsx("h-9 px-3 text-left", className)}>
      <button
        onClick={() => setSort(k)}
        className={clsx("inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium tracking-wide uppercase", sort === k ? "text-fg" : "text-fg-3 hover:text-fg-2")}
      >
        {children}
        {sort === k && <ArrowDown size={11} />}
      </button>
    </th>
  );
}

function ProcessesTab({ node }: { node: FleetNode }) {
  // Rows re-sort on every refresh; hold still while the pointer is on the table so you never act on a row that just moved.
  const [hovering, setHovering] = useState(false);
  const { data, at, reload, loading } = useDetails(node, 5000, hovering);
  const term = useTerminals();
  const fleet = useFleet();
  const m = fleet.states[node.id]?.metrics;
  const [sort, setSort] = useState<SortKey>("cpu");
  const [q, setQ] = useState("");
  const [showAll, setShowAll] = useState(false);
  const kill = (p: ProcessRow, signal: string) => term.open({ node: node.id, action: "kill", params: { pid: String(p.pid), signal } });

  const rows = useMemo(() => {
    const list = (data?.processes ?? []).filter(
      (p) => !p.command.startsWith("[") && (!q || `${p.pid} ${p.user} ${p.command}`.toLowerCase().includes(q.toLowerCase())),
    );
    return list.sort((a, b) => (sort === "cpu" ? b.cpu - a.cpu : b.rss - a.rss));
  }, [data, q, sort]);
  // Bars are relative to the busiest row so small numbers still read.
  const maxCpu = Math.max(1, ...rows.map((r) => r.cpu));
  const maxRss = Math.max(1, ...rows.map((r) => r.rss));

  return (
    <Panel
      title="Processes"
      icon={ListTree}
      flush
      phoneHeader={false}
      right={
        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 text-[11px] text-fg-3 sm:flex">
            {hovering ? (
              <>
                <span className="size-1.5 rounded-full bg-warn" /> paused while you point at the list
              </>
            ) : at ? (
              `refreshes every 5s · ${ago(at)}`
            ) : (
              ""
            )}
          </span>
          {loading && <Spinner size={12} className="text-fg-3" />}
          <SearchBox value={q} onChange={setQ} placeholder="Filter processes…" />
          <Button
            size="sm"
            variant="secondary"
            icon={TerminalSquare}
            onClick={() => term.open({ node: node.id, action: "check", params: { check: "top" } })}
          >
            htop
          </Button>
          <IconButton icon={RefreshCw} label="Refresh" onClick={reload} />
        </div>
      }
    >
      {!data ? (
        <div className="space-y-2 p-4">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="skeleton h-7 rounded" style={{ opacity: 1 - i * 0.13 }} />
          ))}
        </div>
      ) : data.error ? (
        <Empty icon={AlertTriangle} title="Couldn't load processes" hint={data.error} />
      ) : (
        <>
        <div className="space-y-2.5 border-b border-line p-3 md:hidden">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-fg-3" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Filter"
                className="h-11 w-full rounded-xl border border-line bg-well pr-3 pl-10 text-fg placeholder:text-fg-3 focus:border-accent/50"
              />
            </div>
            <button
              onClick={() => term.open({ node: node.id, action: "check", params: { check: "top" } })}
              className="flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-well px-3.5 text-[14px] font-medium text-fg-2 active:bg-line-strong"
            >
              <Gauge size={16} /> htop
            </button>
          </div>
          <div className="grid grid-cols-2 rounded-xl bg-well p-1 ring-1 ring-line">
            {(["cpu", "mem"] as const).map((k) => (
              <button
                key={k}
                onClick={() => setSort(k)}
                className={clsx("h-8 cursor-pointer rounded-lg text-[13px] font-medium", sort === k ? "bg-well-2 text-fg" : "text-fg-3")}
              >
                {k === "cpu" ? "CPU" : "Memory"}
              </button>
            ))}
          </div>
        </div>
        <div className="divide-y divide-line md:hidden">
          {(showAll ? rows : rows.slice(0, 25)).map((p) => {
            const { prog, args } = splitCommand(p.command);
            return (
              <div key={p.pid} className="flex items-center gap-3 py-2.5 pr-2 pl-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="truncate font-mono text-[13.5px] font-semibold text-fg">{prog}</span>
                    <span className="shrink-0 font-mono text-[11px] text-fg-3">
                      {p.pid} · {p.user}
                    </span>
                  </div>
                  {args && <div className="truncate font-mono text-[11.5px] text-fg-3">{args}</div>}
                </div>
                <div className="w-[68px] shrink-0 text-right font-mono text-[12px] leading-tight tabular">
                  <div className={sort === "cpu" ? "text-fg" : "text-fg-3"}>{p.cpu.toFixed(1)}%</div>
                  <div className={sort === "mem" ? "text-fg" : "text-fg-3"}>{bytes(p.rss, 0)}</div>
                </div>
                <Menu
                  items={[
                    { label: `Terminate ${prog}`, hint: "SIGTERM", icon: X, onSelect: () => kill(p, "TERM"), tone: "warning" },
                    { label: `Kill ${prog}`, hint: "SIGKILL", icon: Skull, onSelect: () => kill(p, "KILL"), tone: "danger" },
                  ]}
                  trigger={(tp) => (
                    <button {...tp} aria-label={`Actions for process ${p.pid}`} className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-fg-3 active:bg-well-2">
                      <MoreHorizontal size={18} />
                    </button>
                  )}
                />
              </div>
            );
          })}
        </div>
        <div className="overflow-x-auto max-md:hidden" onPointerEnter={() => setHovering(true)} onPointerLeave={() => setHovering(false)}>
          <table className="w-full table-fixed text-[12.5px]">
            <thead className="border-b border-line bg-paper">
              <tr>
                <Th className="w-[84px] pl-4">PID</Th>
                <Th className="w-[104px]">User</Th>
                <SortTh k="cpu" sort={sort} setSort={setSort} className="w-[150px]">
                  CPU
                </SortTh>
                <SortTh k="mem" sort={sort} setSort={setSort} className="w-[170px]">
                  Memory
                </SortTh>
                <Th className="w-auto">Command</Th>
                <Th className="w-[52px] pr-4" />
              </tr>
            </thead>
            <tbody>
              {(showAll ? rows : rows.slice(0, 25)).map((p) => {
                const { prog, args } = splitCommand(p.command);
                return (
                  <tr key={p.pid} className="group border-b border-line last:border-0 hover:bg-well">
                    <td className="py-1.5 pr-3 pl-4 font-mono text-[12px] text-fg-3 tabular">{p.pid}</td>
                    <td className="truncate px-3 py-1.5 font-mono text-[12px] text-fg-3">{p.user}</td>
                    <td className="px-3 py-1.5">
                      <div className="flex items-center gap-2.5">
                        <span className="w-12 shrink-0 text-right font-mono text-[12px] whitespace-nowrap text-fg tabular">{p.cpu.toFixed(1)}%</span>
                        <Meter value={(p.cpu / maxCpu) * 100} height={4} tone="accent" className="w-14" />
                      </div>
                    </td>
                    <td className="px-3 py-1.5">
                      <Tooltip content={`${p.mem.toFixed(1)}% of ${bytes(m?.memTotal ?? 0, 0)}`}>
                        <div className="flex items-center gap-2.5">
                          <span className="w-[68px] shrink-0 text-right font-mono text-[12px] whitespace-nowrap text-fg-2 tabular">
                            {bytes(p.rss, p.rss > 1024 ** 3 ? 1 : 0)}
                          </span>
                          <Meter value={(p.rss / maxRss) * 100} height={4} tone="ink" className="w-14" />
                        </div>
                      </Tooltip>
                    </td>
                    <td className="truncate px-3 py-1.5 font-mono text-[11.5px]" title={p.command}>
                      <span className="font-semibold text-fg">{prog}</span> <span className="text-fg-3">{args}</span>
                    </td>
                    <td className="py-1 pr-3">
                      <div className="flex justify-end">
                        <Menu
                          items={[
                            { label: `Terminate ${prog} (${p.pid})`, hint: "SIGTERM", icon: X, onSelect: () => kill(p, "TERM"), tone: "warning" },
                            { label: `Kill ${prog} (${p.pid})`, hint: "SIGKILL", icon: Skull, onSelect: () => kill(p, "KILL"), tone: "danger" },
                          ]}
                          trigger={(tp) => (
                            <button
                              {...tp}
                              aria-label={`Actions for process ${p.pid}`}
                              className={clsx(
                                "grid size-6 cursor-pointer place-items-center rounded-md text-fg-3 transition group-hover:text-fg hover:bg-well",
                                tp["aria-expanded"] && "bg-well text-fg",
                              )}
                            >
                              <MoreHorizontal size={15} />
                            </button>
                          )}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 && <Empty icon={Search} title={`No process matches “${q}”`} />}
          {rows.length > 25 && (
            <button
              onClick={() => setShowAll((v) => !v)}
              className="w-full cursor-pointer border-t border-line py-2.5 text-[12px] text-fg-3 hover:bg-well hover:text-fg"
            >
              {showAll ? "Show top 25" : `Show all ${rows.length} processes`}
            </button>
          )}
        </div>
        {rows.length > 25 && (
          <button
            onClick={() => setShowAll((v) => !v)}
            className="w-full cursor-pointer border-t border-line py-3 text-[13px] text-accent md:hidden"
          >
            {showAll ? "Show top 25" : `Show all ${rows.length} processes`}
          </button>
        )}
        </>
      )}
    </Panel>
  );
}

function UpdatesTab({ node }: { node: FleetNode }) {
  const fleet = useFleet();
  const actions = useActions();
  const info = fleet.updates[node.id];
  const loading = !!fleet.updatesLoading[node.id] || (!info && !!fleet.updatesLoading.__all);
  const m = fleet.states[node.id]?.metrics;
  const online = fleet.displayStatus(node.id) === "online";
  const count = info?.count ?? 0;

  return (
    <Panel title="Updates" icon={CloudDownload} right={info && <span className="text-[13px] text-fg-3">checked {ago(info.checkedAt)}</span>}>
      <div className="flex flex-wrap items-center gap-5">
        <div className="flex items-center gap-3.5">
          <div
            className={clsx(
              "grid size-11 place-items-center rounded-full",
              !info ? "tile text-fg-3" : count > 0 ? "bg-accent-soft text-accent" : "bg-ok/12 text-ok",
            )}
          >
            {!info ? <Spinner size={18} /> : count > 0 ? <ArrowUp size={20} /> : <Check size={20} />}
          </div>
          <div>
            <div className="text-[15px] font-semibold text-fg">
              {!info ? "Checking for updates…" : info.error ? "Couldn't check" : count > 0 ? `${count} package${count === 1 ? "" : "s"} can be upgraded` : "Up to date"}
            </div>
            <div className="mt-0.5 text-[12px] text-fg-3">
              Updater <span className="font-mono text-fg-3">{updaterLabel(node.updateOs, m?.pkg) ?? "unknown OS (Update will ask)"}</span>
              {m?.rebootRequired && <span className="text-warn"> · reboot pending from a previous update</span>}
            </div>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {count > 0 ? (
            <>
              <Button variant="ghost" icon={RefreshCw} loading={loading} onClick={() => fleet.refreshUpdates(node.id, true)}>
                Re-check
              </Button>
              <Button variant="primary" icon={Play} disabled={!online} onClick={() => actions.update(node.id)}>
                Install {count} update{count === 1 ? "" : "s"}
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" icon={Play} disabled={!online} onClick={() => actions.update(node.id)}>
                {node.updateScript ? "Run update" : "Run updater anyway"}
              </Button>
              <Button variant="secondary" icon={RefreshCw} loading={loading} onClick={() => fleet.refreshUpdates(node.id, true)}>
                Check now
              </Button>
            </>
          )}
        </div>
      </div>
      {info?.error && (
        <div className="mt-4">
          <Empty icon={AlertTriangle} title="The update check failed" hint={info.error} />
        </div>
      )}
      {count > 0 && (
        <div className="mt-4">
          <PackageList info={info} loading={loading} max={1000} />
        </div>
      )}
      <div className="mt-2">
        <UpdateScriptCard node={node} onEdit={() => actions.editMachine(node.id, "update")} />
      </div>
    </Panel>
  );
}
