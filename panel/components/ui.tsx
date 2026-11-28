"use client";

import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { createPortal } from "react-dom";
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import type { LucideIcon } from "lucide-react";
import { X } from "lucide-react";

/* ---------------- usage colour ---------------- */

/** Meters and figures use the accent until they need attention: warn at 80%, bad at 90%. */
export type Level = "accent" | "warn" | "bad";
export function usageLevel(p: number | null | undefined): Level {
  if (p != null && p >= 90) return "bad";
  if (p != null && p >= 80) return "warn";
  return "accent";
}
/** Text colour for a usage figure: ink until it needs attention. */
export function usageText(p: number | null | undefined): string | undefined {
  const l = usageLevel(p);
  return l === "bad" ? "text-bad" : l === "warn" ? "text-warn" : undefined;
}

/* ---------------- button ---------------- */

type Variant = "primary" | "secondary" | "ghost" | "ink" | "danger";
type Size = "xs" | "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  loading?: boolean;
  /** A count shown as a small pill after the label (pending updates, …). */
  count?: number | null;
}

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-accent text-accent-ink shadow-[0_1px_2px_var(--color-bevel-shade),inset_0_1px_0_rgb(255_255_255/0.18)] hover:brightness-[1.06] disabled:opacity-45",
  secondary: "bg-paper text-fg border border-line-strong hover:bg-well",
  ghost: "text-fg-2 hover:bg-well hover:text-fg",
  ink: "bg-fg text-paper shadow-[0_1px_2px_var(--color-bevel-shade)] hover:opacity-90",
  danger: "bg-paper text-bad border border-bad/35 hover:border-bad/55 hover:bg-bad/6",
};

const SIZES: Record<Size, string> = {
  xs: "h-7 px-2.5 text-[12px] gap-1.5 pointer-coarse:h-9 pointer-coarse:px-3",
  sm: "h-8 px-3.5 text-[13px] gap-1.5 pointer-coarse:h-10 pointer-coarse:px-4",
  md: "h-[38px] px-4 text-[14px] gap-2 pointer-coarse:h-11 pointer-coarse:px-5",
  lg: "h-12 w-full px-5 text-[15px] gap-2",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "secondary", size = "md", icon: Icon, iconRight: IconRight, loading, count, className, children, disabled, ...rest },
  ref,
) {
  const iconSize = size === "xs" ? 13 : size === "sm" ? 15 : 16;
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={clsx(
        "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full font-medium whitespace-nowrap transition-[background,border,color,box-shadow,opacity,filter] duration-150 select-none active:translate-y-px disabled:pointer-events-none disabled:opacity-45",
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...rest}
    >
      {loading ? <Spinner size={iconSize} /> : Icon ? <Icon size={iconSize} strokeWidth={2} /> : null}
      {children}
      {count != null && count > 0 && (
        <span
          className={clsx(
            "-mr-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[12px] font-medium tabular",
            variant === "primary" ? "bg-white/20 text-accent-ink" : variant === "ink" ? "bg-paper/20 text-paper" : "bg-accent-soft text-accent",
          )}
        >
          {count}
        </span>
      )}
      {IconRight && <IconRight size={iconSize} strokeWidth={2} className="opacity-70" />}
    </button>
  );
});

/**
 * Round icon button. From 30px up it gets the outlined pill look (paper, 1px line);
 * smaller ones sit inline in dense rows without a border unless asked.
 */
export function IconButton({
  icon: Icon,
  label,
  className,
  size = 36,
  tone = "default",
  outline,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: LucideIcon;
  label: string;
  size?: number;
  tone?: "default" | "danger" | "chrome";
  outline?: boolean;
}) {
  const bordered = outline ?? size >= 30;
  return (
    <Tooltip content={label}>
      <button
        aria-label={label}
        className={clsx(
          "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 disabled:pointer-events-none disabled:opacity-40 pointer-coarse:min-h-11 pointer-coarse:min-w-11",
          tone === "chrome"
            ? "border border-chrome-line text-chrome-fg-2 hover:bg-chrome-raised hover:text-chrome-fg"
            : tone === "danger"
              ? clsx("text-fg-2 hover:bg-bad/8 hover:text-bad", bordered && "border border-line bg-paper")
              : clsx("text-fg-2 hover:bg-well hover:text-fg aria-expanded:bg-well aria-expanded:text-fg", bordered && "border border-line bg-paper"),
          className,
        )}
        style={{ width: size, height: size }}
        {...rest}
      >
        <Icon size={Math.max(13, Math.round(size * 0.47))} strokeWidth={2} />
      </button>
    </Tooltip>
  );
}

export function Spinner({ size = 14, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={clsx("animate-spin-slow", className)} aria-hidden>
      <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2.5" />
      <path d="M21.5 12a9.5 9.5 0 0 0-9.5-9.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

/* ---------------- small bits ---------------- */

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd
      className={clsx(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-[6px] border border-line bg-paper px-1.5 font-mono text-[11px] leading-none text-fg-3",
        className,
      )}
    >
      {children}
    </kbd>
  );
}

const TONES = {
  neutral: "bg-well-2 text-fg-2",
  accent: "bg-accent-soft text-accent",
  ok: "bg-ok/12 text-ok",
  warn: "bg-warn/12 text-warn",
  bad: "bg-bad/10 text-bad",
  ink: "bg-fg text-paper",
  outline: "bg-transparent text-fg-2 ring-1 ring-line-strong ring-inset",
};
export type Tone = keyof typeof TONES;

export function Badge({
  tone = "neutral",
  icon: Icon,
  children,
  className,
  mono,
}: {
  tone?: Tone;
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
  mono?: boolean;
}) {
  return (
    <span
      className={clsx(
        "inline-flex h-[22px] items-center gap-1 rounded-full px-2 text-[12px] font-medium whitespace-nowrap",
        mono && "font-mono tabular",
        TONES[tone],
        className,
      )}
    >
      {Icon && <Icon size={12} strokeWidth={2.25} />}
      {children}
    </span>
  );
}

export function StatusDot({ status, size = 8 }: { status: string; size?: number }) {
  const color =
    status === "online"
      ? "text-ok bg-ok"
      : status === "offline" || status === "powered-off"
        ? "text-bad bg-bad"
        : status === "rebooting" || status === "shutting-down"
          ? "text-warn bg-warn"
          : "text-fg-4 bg-fg-4";
  const halo = status === "online" || status === "rebooting" || status === "shutting-down";
  return (
    <span
      className={clsx("inline-block shrink-0 rounded-full", color, status !== "online" && halo && "animate-pulse-dot")}
      style={{ width: size, height: size, boxShadow: halo ? `0 0 0 ${size >= 7 ? 3 : 2}px color-mix(in srgb, currentColor 18%, transparent)` : undefined }}
      aria-hidden
    />
  );
}

const METER_FILL: Record<Level | "ink" | "ok", string> = {
  accent: "bg-accent",
  warn: "bg-warn",
  bad: "bg-bad",
  ink: "bg-fg",
  ok: "bg-ok",
};

/** 6px pill: flat accent fill, then warn at 80% and bad at 90% (unless a tone is forced). */
export function Meter({
  value,
  tone,
  className,
  height = 6,
}: {
  value: number | null | undefined;
  tone?: "accent" | "ink" | "ok" | "warn" | "bad";
  className?: string;
  height?: number;
}) {
  const v = Math.max(0, Math.min(100, value ?? 0));
  const t = tone ?? usageLevel(value);
  return (
    <div className={clsx("relative w-full overflow-hidden rounded-full bg-well-2", className)} style={{ height }}>
      <div
        className={clsx("absolute inset-y-0 left-0 rounded-full transition-[width] duration-700 ease-out", METER_FILL[t])}
        style={{ width: `${v}%` }}
      />
    </div>
  );
}

export function SectionTitle({ children, right, className }: { children: ReactNode; right?: ReactNode; className?: string }) {
  return (
    <div className={clsx("mb-3 flex items-center justify-between gap-3", className)}>
      <h2 className="text-[11px] font-semibold tracking-[0.1em] text-fg-3 uppercase">{children}</h2>
      {right}
    </div>
  );
}

export function Empty({ icon: Icon, title, hint }: { icon: LucideIcon; title: string; hint?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <div className="tile mb-1 size-11">
        <Icon size={18} />
      </div>
      <div className="text-[14px] font-medium text-fg">{title}</div>
      {hint && <div className="max-w-sm text-[13px] text-fg-3">{hint}</div>}
    </div>
  );
}

/* ---------------- bubbly card ---------------- */

/**
 * The card: paper with a small header (icon, title, readout on the right) and the content
 * pressed into a well. inset="plain" drops the well for lists (System, Interface).
 */
export function Card({
  title,
  icon: Icon,
  right,
  children,
  className,
  wellClassName,
  inset = "well",
  as: El = "section",
  header,
}: {
  title?: ReactNode;
  icon?: LucideIcon;
  right?: ReactNode;
  children?: ReactNode;
  className?: string;
  wellClassName?: string;
  inset?: "well" | "plain" | "none";
  as?: "section" | "article" | "div";
  /** Replaces the default header row. */
  header?: ReactNode;
}) {
  return (
    <El className={clsx("card card-pad flex flex-col", className)}>
      {header ??
        (title != null && (
          <div className="card-header">
            {Icon && <Icon size={16} className="shrink-0 text-fg-3" />}
            <h3 className="min-w-0 truncate text-[14px] font-medium text-fg">{title}</h3>
            {right != null && <div className="ml-auto flex shrink-0 items-center gap-2 text-[13px] text-fg-3">{right}</div>}
          </div>
        ))}
      {inset === "none" ? (
        children
      ) : (
        <div className={clsx(inset === "well" ? "well px-[18px] py-4" : "well-plain px-2.5 pt-1 pb-2.5", "min-w-0 flex-1", wellClassName)}>{children}</div>
      )}
    </El>
  );
}

/* ---------------- segmented control ---------------- */

export function Segmented<T extends string>({
  items,
  value,
  onChange,
  className,
  size = "md",
  label,
}: {
  items: { id: T; label: ReactNode; badge?: ReactNode; disabled?: boolean }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
  size?: "sm" | "md";
  label?: string;
}) {
  return (
    <div role="tablist" aria-label={label} className={clsx("rail inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full bg-well-2 p-[3px]", className)}>
      {items.map((it) => {
        const active = it.id === value;
        return (
          <button
            key={it.id}
            role="tab"
            aria-selected={active}
            disabled={it.disabled}
            onClick={() => onChange(it.id)}
            className={clsx(
              "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full font-medium whitespace-nowrap transition-[background,color,box-shadow] duration-150 disabled:cursor-default disabled:opacity-40",
              size === "sm" ? "h-[26px] px-2.5 text-[12px]" : "h-8 px-3.5 text-[13px] pointer-coarse:h-10",
              active
                ? "bg-paper text-fg shadow-[0_0_0_1px_var(--color-line),0_1px_2px_var(--color-bevel-shade)]"
                : "text-fg-3 hover:text-fg",
            )}
          >
            {it.label}
            {it.badge}
          </button>
        );
      })}
    </div>
  );
}

/* ---------------- toggle + setting row ---------------- */

export function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={clsx(
        "relative inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-150 disabled:cursor-default disabled:opacity-45",
        checked ? "bg-accent" : "bg-well-2 shadow-[inset_0_0_0_1px_var(--color-line)]",
      )}
    >
      <span
        className={clsx(
          "absolute size-[18px] rounded-full transition-transform duration-150",
          checked ? "translate-x-[19px] bg-white shadow-[0_1px_2px_rgb(0_0_0/0.25)]" : "translate-x-[3px] bg-paper shadow-[0_0_0_1px_var(--color-line-strong),0_1px_2px_var(--color-bevel-shade)]",
        )}
      />
    </button>
  );
}

export function SettingRow({ title, help, children }: { title: ReactNode; help?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex items-center gap-4 border-line py-3.5 not-last:border-b">
      <div className="min-w-0 flex-1">
        <div className="text-[14px] font-medium text-fg">{title}</div>
        {help && <div className="mt-0.5 text-[13px] leading-relaxed text-fg-3">{help}</div>}
      </div>
      {children}
    </div>
  );
}

/* ---------------- tooltip ---------------- */

export function Tooltip({
  content,
  children,
  side = "top",
}: {
  content: ReactNode;
  children: ReactNode;
  side?: "top" | "bottom" | "right";
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const id = useId();

  const show = (e: React.SyntheticEvent<HTMLElement>) => {
    // On touch screens a tap would pop the tooltip over what you just tapped.
    if (window.matchMedia("(hover: none)").matches) return;
    // The wrapper is display:contents, so measure the wrapped element.
    const el = ((e.currentTarget as HTMLElement).firstElementChild ?? e.currentTarget) as HTMLElement;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const r = el.getBoundingClientRect();
      if (side === "bottom") setPos({ x: r.left + r.width / 2, y: r.bottom + 8 });
      else if (side === "right") setPos({ x: r.right + 8, y: r.top + r.height / 2 });
      else setPos({ x: r.left + r.width / 2, y: r.top - 8 });
      setOpen(true);
    }, 350);
  };
  const hide = () => {
    if (timer.current) clearTimeout(timer.current);
    setOpen(false);
  };
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  if (!content) return children;
  return (
    <>
      <span
        className="contents"
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        onPointerDown={hide}
        aria-describedby={open ? id : undefined}
      >
        {children}
      </span>
      {open &&
        pos &&
        createPortal(
          <div
            id={id}
            role="tooltip"
            className="pointer-events-none fixed z-[100] animate-fade-up rounded-[8px] bg-fg px-2 py-1 text-[12px] font-medium whitespace-nowrap text-paper shadow-[0_6px_20px_-6px_rgb(0_0_0/0.35)]"
            style={{
              left: pos.x,
              top: pos.y,
              transform:
                side === "bottom" ? "translate(-50%, 0)" : side === "right" ? "translate(0, -50%)" : "translate(-50%, -100%)",
            }}
          >
            {content}
          </div>,
          document.body,
        )}
    </>
  );
}

/* ---------------- modal ---------------- */

export function Modal({
  open,
  onClose,
  title,
  description,
  icon: Icon,
  tone = "neutral",
  children,
  footer,
  width = 480,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  icon?: LucideIcon;
  tone?: Tone;
  children?: ReactNode;
  footer?: ReactNode;
  width?: number;
}) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    requestAnimationFrame(() => {
      // An explicit [data-autofocus] wins over whatever field comes first in the DOM.
      const target =
        panel.current?.querySelector<HTMLElement>("[data-autofocus]") ??
        panel.current?.querySelector<HTMLElement>("input, textarea, button:not([data-close])");
      target?.focus();
    });
    return () => {
      window.removeEventListener("keydown", onKey, true);
      prev?.focus?.();
    };
  }, [open, onClose]);

  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-end justify-center sm:items-start sm:overflow-y-auto sm:px-4 sm:pt-[12vh] sm:pb-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <div className="fixed inset-0 bg-black/45 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            className="relative w-full overflow-hidden rounded-[20px] border border-line bg-paper shadow-[0_30px_80px_-24px_rgb(0_0_0/0.45)] max-h-[calc(100dvh-64px)] overflow-y-auto max-sm:max-h-[92dvh] max-sm:overscroll-contain max-sm:rounded-t-[22px] max-sm:rounded-b-none max-sm:border-b-0 max-sm:pb-[env(safe-area-inset-bottom)]"
            style={{ maxWidth: width }}
            initial={{ opacity: 0, y: 24, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.99 }}
            transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <div className="mx-auto mt-2.5 -mb-1 h-1 w-10 rounded-full bg-line-strong sm:hidden" aria-hidden />
            <div className="flex items-start gap-3.5 px-5 pt-5 pb-1">
              {Icon && (
                <div className={clsx("grid size-9 shrink-0 place-items-center rounded-full max-sm:hidden", tone === "neutral" ? "tile" : TONES[tone])}>
                  <Icon size={17} strokeWidth={2} />
                </div>
              )}
              <div className="min-w-0 flex-1 pt-0.5">
                <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-fg max-sm:text-[17px]">{title}</h2>
                {description && <div className="mt-1 text-[13px] leading-relaxed text-fg-3 max-sm:text-[14px]">{description}</div>}
              </div>
              <button
                data-close
                onClick={onClose}
                aria-label="Close"
                className="-mt-1 -mr-1 grid size-8 cursor-pointer place-items-center rounded-full text-fg-3 hover:bg-well hover:text-fg pointer-coarse:size-10 pointer-coarse:-mt-2 pointer-coarse:-mr-2"
              >
                <X size={15} />
              </button>
            </div>
            {children && <div className="px-5 pt-3 pb-1">{children}</div>}
            {footer && (
              <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-line bg-well px-5 py-3 max-sm:sticky max-sm:bottom-0 max-sm:pb-4">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/* ---------------- dropdown menu ---------------- */

export interface MenuItem {
  label: string;
  icon?: LucideIcon;
  onSelect: () => void;
  tone?: "default" | "danger" | "warning";
  hint?: ReactNode;
  disabled?: boolean;
  separatorBefore?: boolean;
}

export function Menu({
  trigger,
  items,
  align = "end",
}: {
  trigger: (props: { onClick: (e: React.MouseEvent) => void; "aria-expanded": boolean; "aria-haspopup": "menu" }) => ReactNode;
  items: MenuItem[];
  align?: "start" | "end";
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number; up: boolean } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const [focus, setFocus] = useState(0);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) close();
    };
    const enabled = items.map((it, i) => (it.disabled ? -1 : i)).filter((i) => i >= 0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setFocus((f) => {
          const at = enabled.indexOf(f);
          const n = e.key === "ArrowDown" ? (at + 1) % enabled.length : (at - 1 + enabled.length) % enabled.length;
          return enabled[n];
        });
      } else if (e.key === "Enter") {
        e.preventDefault();
        const it = items[focus];
        if (it && !it.disabled) {
          close();
          it.onSelect();
        }
      }
    };
    setTimeout(() => document.addEventListener("mousedown", onDown), 0);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [open, items, focus, close]);

  const onClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const up = r.bottom + 260 > window.innerHeight;
    setPos({ x: align === "end" ? r.right : r.left, y: up ? r.top - 6 : r.bottom + 6, up });
    setFocus(items.findIndex((i) => !i.disabled));
    setOpen((o) => !o);
  };

  return (
    <>
      {trigger({ onClick, "aria-expanded": open, "aria-haspopup": "menu" })}
      {open &&
        pos &&
        createPortal(
          <div
            ref={ref}
            role="menu"
            className="fixed z-[90] min-w-[200px] animate-fade-up rounded-[13px] border border-line bg-paper p-1 shadow-[0_20px_50px_-16px_rgb(0_0_0/0.35),0_1px_2px_var(--color-bevel-shade)]"
            style={{
              left: align === "end" ? undefined : pos.x,
              right: align === "end" ? window.innerWidth - pos.x : undefined,
              top: pos.up ? undefined : pos.y,
              bottom: pos.up ? window.innerHeight - pos.y : undefined,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {items.map((it, i) => (
              <div key={it.label}>
                {it.separatorBefore && <div className="mx-1 my-1 h-px bg-line" />}
                <button
                  role="menuitem"
                  disabled={it.disabled}
                  onMouseEnter={() => setFocus(i)}
                  onClick={() => {
                    close();
                    it.onSelect();
                  }}
                  className={clsx(
                    "flex w-full cursor-pointer items-center gap-2.5 rounded-[9px] px-2.5 py-1.5 text-left text-[13px] disabled:cursor-default disabled:opacity-40 pointer-coarse:py-2.5 pointer-coarse:text-[14px]",
                    focus === i && "bg-well",
                    it.tone === "danger" ? "text-bad" : it.tone === "warning" ? "text-warn" : "text-fg-2",
                  )}
                >
                  {it.icon && <it.icon size={14} strokeWidth={2} className="shrink-0 opacity-80" />}
                  <span className="flex-1">{it.label}</span>
                  {it.hint && <span className="text-[12px] text-fg-3">{it.hint}</span>}
                </button>
              </div>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}

/* ---------------- hold-to-confirm ---------------- */

/** A destructive button that fires only after being held for `ms`. */
export function HoldButton({
  onConfirm,
  children,
  icon: Icon,
  tone = "bad",
  ms = 900,
  className,
  solid,
}: {
  solid?: boolean;
  onConfirm: () => void;
  children: ReactNode;
  icon?: LucideIcon;
  tone?: "bad" | "warn";
  ms?: number;
  className?: string;
}) {
  const [progress, setProgress] = useState(0);
  const raf = useRef<number | null>(null);
  const start = useRef<number | null>(null);
  const fired = useRef(false);

  const stop = () => {
    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = null;
    start.current = null;
    if (!fired.current) setProgress(0);
  };
  const begin = () => {
    if (raf.current || fired.current) return;
    navigator.vibrate?.(10);
    start.current = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - (start.current ?? t)) / ms);
      setProgress(p);
      if (p >= 1) {
        fired.current = true;
        raf.current = null;
        navigator.vibrate?.([20, 40, 20]);
        onConfirm();
        return;
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };
  useEffect(
    () => () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    },
    [],
  );

  const c = tone === "bad" ? "var(--color-bad)" : "var(--color-warn)";
  return (
    <button
      data-autofocus
      onPointerDown={begin}
      onPointerUp={stop}
      onPointerLeave={stop}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
          e.preventDefault();
          begin();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === "Enter" || e.key === " ") stop();
      }}
      className={clsx(
        "relative inline-flex h-[38px] cursor-pointer touch-none items-center justify-center gap-2 overflow-hidden rounded-full px-4 text-[14px] font-medium select-none pointer-coarse:h-11",
        className,
      )}
      style={
        solid
          ? { color: "#ffffff", background: c }
          : {
              color: c,
              background: "var(--color-paper)",
              boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${c} 40%, transparent)`,
            }
      }
    >
      <span
        aria-hidden
        className="absolute inset-y-0 left-0"
        style={{
          width: `${progress * 100}%`,
          background: solid ? "rgb(0 0 0 / 0.22)" : `color-mix(in srgb, ${c} 16%, transparent)`,
        }}
      />
      <span className="relative inline-flex items-center gap-2">
        {Icon && <Icon size={16} strokeWidth={2.2} />}
        {children}
      </span>
    </button>
  );
}

/* ---------------- copy ---------------- */

export function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      setTimeout(() => setCopied((c) => (c === text ? null : c)), 1400);
    } catch {
      /* clipboard blocked */
    }
  }, []);
  return { copied, copy };
}
