"use client";

import clsx from "clsx";
import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import { HoldButton, Modal } from "../ui";
import { PROVIDER_LOGOS, type ProviderLogo } from "./provider-logos";

/**
 * Providers are told apart by name and logo, in ink: the accent stays for actions and charts.
 * `mark` is the letter shown for providers without a logo.
 */
const PROVIDER_STYLE: Record<string, { label: string; logo?: ProviderLogo; mark?: string }> = {
  claude: { label: "Claude", logo: "claude" },
  anthropic: { label: "Claude", logo: "claude" },
  codex: { label: "Codex", logo: "codex" },
  openai: { label: "OpenAI", logo: "openai" },
  "openai-compatibility": { label: "OpenAI-compatible", mark: "⇄" },
  gemini: { label: "Gemini", logo: "gemini" },
  google: { label: "Google", logo: "gemini" },
  "gemini-cli": { label: "Gemini CLI", logo: "geminicli" },
  vertex: { label: "Vertex", logo: "vertexai" },
  aistudio: { label: "AI Studio", logo: "aistudio" },
  antigravity: { label: "Antigravity", logo: "antigravity" },
  xai: { label: "Grok", logo: "grok" },
  kimi: { label: "Kimi", logo: "kimi" },
  "kimi-ai": { label: "Kimi", logo: "kimi" },
  moonshot: { label: "Kimi", logo: "kimi" },
  devin: { label: "Devin", logo: "devin" },
  meta: { label: "Meta AI", logo: "meta" },
  qwen: { label: "Qwen", logo: "qwen" },
  iflow: { label: "iFlow", mark: "i" },
};

export function providerStyle(id: string | null | undefined): { label: string; logo?: ProviderLogo; mark?: string; text: string } {
  const key = (id ?? "").toLowerCase();
  // CPA names OpenAI-compatible upstreams "openai-compatible-<name>"
  if (key.startsWith("openai-compatible-")) return { ...PROVIDER_STYLE["openai-compatibility"], label: key.slice("openai-compatible-".length), text: "text-fg" };
  const s = PROVIDER_STYLE[key];
  return s ? { ...s, text: "text-fg" } : { label: id ?? "Unknown", mark: (id ?? "?").slice(0, 1).toUpperCase(), text: "text-fg" };
}

/** A provider's logo in a round tile. Small ones (16px rows) drop the tile, so the logo stays readable. */
export function ProviderMark({ provider, size = 30 }: { provider: string | null | undefined; size?: number }) {
  const s = providerStyle(provider);
  const bare = !!s.logo && size < 20;
  const glyph = bare ? size - 2 : Math.round(size * 0.6);
  return (
    <span
      className={clsx("font-semibold", bare ? "grid shrink-0 place-items-center" : "tile")}
      // Inline colour: .tile sets its own and would win over a text-fg class.
      style={{ width: size, height: size, fontSize: Math.round(size * 0.45), color: "var(--color-fg)" }}
      aria-hidden
    >
      {s.logo ? (
        <svg width={glyph} height={glyph} viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" clipRule="evenodd">
          {PROVIDER_LOGOS[s.logo].map((d) => (
            <path key={d} d={d} />
          ))}
        </svg>
      ) : (
        s.mark
      )}
    </span>
  );
}

export function Section({
  title,
  hint,
  right,
  children,
  className,
}: {
  title: string;
  hint?: React.ReactNode;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={clsx("mb-8", className)}>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[11px] font-semibold tracking-[0.09em] text-fg-3 uppercase">{title}</h2>
          {hint && <p className="mt-1 text-[12.5px] text-fg-3">{hint}</p>}
        </div>
        {right && <div className="flex flex-wrap items-center gap-2">{right}</div>}
      </div>
      {children}
    </section>
  );
}

export function Stat({ icon: Icon, iconClass, label, value, sub }: { icon: LucideIcon; iconClass: string; label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="card flex min-h-[104px] flex-col rounded-xl px-4 pt-3.5 pb-3">
      <div className="flex items-center gap-2 text-[11.5px] font-medium text-fg-3">
        <Icon size={13} className={iconClass} />
        {label}
      </div>
      <div className="figure mt-2 text-[26px] leading-none font-semibold text-fg">{value}</div>
      {sub && <div className="mt-1.5 truncate text-[11.5px] text-fg-3">{sub}</div>}
    </div>
  );
}

/** "sk-abc…wxyz" — enough to tell keys apart. */
export function mask(key: string): string {
  if (!key) return "";
  if (key.length <= 12) return "••••••";
  return `${key.slice(0, Math.min(10, key.length - 8))}…${key.slice(-4)}`;
}

/** A remove dialog that needs a hold, like the panel's other destructive actions. */
export function ConfirmRemove({
  open,
  onClose,
  title,
  description,
  onConfirm,
  label = "Hold to remove",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description: React.ReactNode;
  onConfirm: () => Promise<void> | void;
  label?: string;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal
      open={open}
      onClose={onClose}
      tone="bad"
      title={title}
      description={description}
      footer={
        <HoldButton
          onConfirm={async () => {
            setBusy(true);
            try {
              await onConfirm();
              onClose();
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Removing…" : label}
        </HoldButton>
      }
    />
  );
}

export function Field({ label, hint, children }: { label: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[12px] font-medium text-fg-3">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11.5px] text-fg-3">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "h-9 w-full rounded-[10px] border border-line-strong bg-paper px-3 text-[13px] text-fg placeholder:text-fg-3 transition-colors focus:border-accent pointer-coarse:h-11";
export const textareaCls =
  "w-full rounded-[10px] border border-line-strong bg-paper px-3 py-2 font-mono text-[12.5px] leading-relaxed text-fg placeholder:text-fg-3 transition-colors focus:border-accent";

export function Toggle({ checked, onChange, disabled, label }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={clsx(
        "relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors disabled:cursor-default disabled:opacity-50",
        checked ? "bg-accent" : "bg-line-strong",
      )}
    >
      <span className={clsx("absolute top-0.5 size-4 rounded-full bg-white shadow transition-[left]", checked ? "left-[18px]" : "left-0.5")} />
    </button>
  );
}

/** Tiny success/failure bars for the last N time buckets. */
export function RequestBars({ buckets, height = 18 }: { buckets: { success?: number; failed?: number }[]; height?: number }) {
  const max = Math.max(1, ...buckets.map((b) => (b.success ?? 0) + (b.failed ?? 0)));
  if (!buckets.some((b) => (b.success ?? 0) + (b.failed ?? 0) > 0)) return <span className="text-[11px] text-fg-3">no requests yet</span>;
  return (
    <span className="flex items-end gap-[2px]" style={{ height }} aria-hidden>
      {buckets.map((b, i) => {
        const ok = b.success ?? 0;
        const bad = b.failed ?? 0;
        const h = ((ok + bad) / max) * height;
        return (
          <span key={i} className="flex w-[4px] flex-col-reverse overflow-hidden rounded-[1.5px] bg-well" style={{ height }}>
            <span className="bg-ok/80" style={{ height: (ok / Math.max(1, ok + bad)) * h }} />
            <span className="bg-bad" style={{ height: (bad / Math.max(1, ok + bad)) * h }} />
          </span>
        );
      })}
    </span>
  );
}
