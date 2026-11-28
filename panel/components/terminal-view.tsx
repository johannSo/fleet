"use client";

import { useEffect, useRef } from "react";
import type { Terminal } from "@xterm/xterm";
import type { FitAddon } from "@xterm/addon-fit";
import "@xterm/xterm/css/xterm.css";
import { useAppearance } from "./appearance";
import { useTerminals } from "./terminal-provider";

/** ANSI colours readable on paper (light) and on dark paper; the rest comes from the theme tokens. */
const ANSI = {
  light: {
    black: "#18181b",
    red: "#c42b1c",
    green: "#15803d",
    yellow: "#a16207",
    blue: "#1d4ed8",
    magenta: "#a21caf",
    cyan: "#0e7490",
    white: "#6e6e78",
    brightBlack: "#71717a",
    brightRed: "#dc2626",
    brightGreen: "#16a34a",
    brightYellow: "#b45309",
    brightBlue: "#2563eb",
    brightMagenta: "#c026d3",
    brightCyan: "#0891b2",
    brightWhite: "#3f3f46",
  },
  dark: {
    black: "#2a2a2e",
    red: "#f05252",
    green: "#22c55e",
    yellow: "#f59e0b",
    blue: "#60a5fa",
    magenta: "#c084fc",
    cyan: "#22d3ee",
    white: "#d4d4d8",
    brightBlack: "#71717a",
    brightRed: "#f87171",
    brightGreen: "#4ade80",
    brightYellow: "#fbbf24",
    brightBlue: "#93c5fd",
    brightMagenta: "#d8b4fe",
    brightCyan: "#67e8f9",
    brightWhite: "#fafafa",
  },
};

/** "#2f6bff" → "rgba(47,107,255,a)"; xterm wants a colour it can parse, not a color-mix(). */
function alpha(hex: string, a: number): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return `rgba(127,127,127,${a})`;
  const n = parseInt(m[1], 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

/** The xterm theme for the current data-theme / data-accent on <html>. */
export function xtermTheme() {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim();
  const dark = document.documentElement.getAttribute("data-theme") === "dark";
  const paper = v("--color-paper") || (dark ? "#121214" : "#ffffff");
  const fg = v("--color-fg") || (dark ? "#f4f4f5" : "#0a0a0b");
  const accent = v("--color-accent") || "#2f6bff";
  return {
    background: paper,
    foreground: fg,
    cursor: accent,
    cursorAccent: paper,
    selectionBackground: alpha(accent, dark ? 0.38 : 0.22),
    selectionInactiveBackground: v("--color-well-2") || (dark ? "#232326" : "#eaeaec"),
    ...(dark ? ANSI.dark : ANSI.light),
  };
}

/** One xterm bound to one server-side PTY session. Stays mounted while hidden. */
export function TerminalView({ id, visible }: { id: string; visible: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const term = useRef<Terminal | null>(null);
  const fit = useRef<FitAddon | null>(null);
  const { subscribe, send, size, applyMods, fontSize, setFontSize } = useTerminals();
  const fontRef = useRef(fontSize);
  const setFontSizeRef = useRef(setFontSize);
  useEffect(() => {
    setFontSizeRef.current = setFontSize;
  }, [setFontSize]);
  const visibleRef = useRef(visible);
  useEffect(() => {
    visibleRef.current = visible;
  }, [visible]);

  useEffect(() => {
    let disposed = false;
    let unsub: (() => void) | null = null;
    let ro: ResizeObserver | null = null;

    (async () => {
      const [{ Terminal }, { FitAddon }, { WebLinksAddon }] = await Promise.all([
        import("@xterm/xterm"),
        import("@xterm/addon-fit"),
        import("@xterm/addon-web-links"),
      ]);
      if (disposed || !host.current) return;
      await document.fonts?.ready;
      const t = new Terminal({
        fontFamily: getComputedStyle(document.body).getPropertyValue("--font-mono") || "monospace",
        fontSize: fontRef.current,
        lineHeight: 1.25,
        letterSpacing: 0,
        cursorBlink: true,
        cursorStyle: "bar",
        cursorWidth: 2,
        scrollback: 10_000,
        allowProposedApi: true,
        theme: xtermTheme(),
        macOptionIsMeta: true,
        smoothScrollDuration: 80,
      });
      const f = new FitAddon();
      t.loadAddon(f);
      t.loadAddon(new WebLinksAddon((_e, uri) => window.open(uri, "_blank", "noopener")));
      t.open(host.current);
      term.current = t;
      fit.current = f;

      t.onData((data) => send({ t: "input", id, data: applyMods(data) }));
      t.onResize(({ cols, rows }) => {
        size.current = { cols, rows };
        send({ t: "resize", id, cols, rows });
      });

      unsub = subscribe(id, (msg) => {
        if (msg.kind === "replay") {
          t.reset();
          t.write(msg.data);
        } else if (msg.kind === "data") {
          t.write(msg.data);
        } else if (msg.kind === "exit") {
          const ok = msg.code === 0;
          t.write(
            `\r\n\x1b[90m${"─".repeat(Math.max(8, Math.min(t.cols - 2, 60)))}\x1b[0m\r\n` +
              `\x1b[${ok ? "32" : "31"}m${ok ? "✓" : "✕"} process exited with code ${msg.code ?? "?"}\x1b[0m\r\n`,
          );
        }
      });

      const doFit = () => {
        if (!visibleRef.current || !host.current || host.current.clientWidth < 50) return;
        try {
          f.fit();
        } catch {
          /* not laid out yet */
        }
      };
      // Two-finger pinch changes the font size (phones have no ctrl+scroll).
      let pinch: { d: number; size: number } | null = null;
      const dist = (e: TouchEvent) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      const el = host.current;
      el.addEventListener("touchstart", (e) => {
        if (e.touches.length === 2) pinch = { d: dist(e), size: fontRef.current };
      }, { passive: true });
      el.addEventListener("touchmove", (e) => {
        if (!pinch || e.touches.length !== 2) return;
        const next = Math.round(pinch.size * (dist(e) / pinch.d));
        if (next !== fontRef.current) setFontSizeRef.current(next);
      }, { passive: true });
      el.addEventListener("touchend", () => {
        pinch = null;
      });

      ro = new ResizeObserver(() => requestAnimationFrame(doFit));
      ro.observe(host.current);
      doFit();
      if (visibleRef.current) t.focus();
    })();

    return () => {
      disposed = true;
      unsub?.();
      ro?.disconnect();
      term.current?.dispose();
      term.current = null;
    };
  }, [id, send, subscribe, size, applyMods]);

  // Follow the theme and accent: Settings › Appearance, another tab, or the OS switching to dark.
  const appearance = useAppearance();
  useEffect(() => {
    const t = term.current;
    if (!t) return;
    const r = requestAnimationFrame(() => {
      t.options.theme = xtermTheme();
    });
    return () => cancelAnimationFrame(r);
  }, [appearance.resolved, appearance.accent]);

  useEffect(() => {
    fontRef.current = fontSize;
    const t = term.current;
    if (!t || t.options.fontSize === fontSize) return;
    t.options.fontSize = fontSize;
    try {
      fit.current?.fit();
    } catch {
      /* ignore */
    }
  }, [fontSize]);

  useEffect(() => {
    if (!visible) return;
    const r = requestAnimationFrame(() => {
      try {
        fit.current?.fit();
      } catch {
        /* ignore */
      }
      term.current?.focus();
    });
    return () => cancelAnimationFrame(r);
  }, [visible]);

  return <div ref={host} data-term={id} className="h-full w-full" style={{ display: visible ? "block" : "none" }} />;
}
