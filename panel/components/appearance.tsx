"use client";

import { MotionConfig } from "motion/react";
import { useEffect, useSyncExternalStore } from "react";
import {
  ACCENTS,
  DEFAULT_ACCENT,
  DEFAULT_REDUCE_MOTION,
  DEFAULT_SPARKLINES,
  DEFAULT_THEME,
  FALLBACK_THEME,
  STORAGE,
  THEMES,
  type Accent,
  type ThemeChoice,
} from "@/lib/appearance";

export interface Appearance {
  theme: ThemeChoice;
  /** The theme actually shown: "system" resolved against the OS. */
  resolved: "light" | "dark";
  accent: Accent;
  sparklines: boolean;
  reduceMotion: boolean;
}

const EVENT = "fleet:appearance";
const SERVER: Appearance = {
  theme: DEFAULT_THEME,
  resolved: FALLBACK_THEME,
  accent: DEFAULT_ACCENT,
  sparklines: DEFAULT_SPARKLINES,
  reduceMotion: DEFAULT_REDUCE_MOTION,
};

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage blocked: the choice lasts for this page only */
  }
}

function systemTheme(): "light" | "dark" {
  if (window.matchMedia("(prefers-color-scheme: dark)").matches) return "dark";
  if (window.matchMedia("(prefers-color-scheme: light)").matches) return "light";
  return FALLBACK_THEME;
}

let snapshot: Appearance = SERVER;
function compute(): Appearance {
  const t = read(STORAGE.theme);
  const a = read(STORAGE.accent);
  const s = read(STORAGE.sparklines);
  const r = read(STORAGE.reduceMotion);
  const theme = (THEMES as readonly string[]).includes(t ?? "") ? (t as ThemeChoice) : DEFAULT_THEME;
  const next: Appearance = {
    theme,
    resolved: theme === "system" ? systemTheme() : theme,
    accent: (ACCENTS as readonly string[]).includes(a ?? "") ? (a as Accent) : DEFAULT_ACCENT,
    sparklines: s == null ? DEFAULT_SPARKLINES : s === "1",
    reduceMotion: r == null ? DEFAULT_REDUCE_MOTION : r === "1",
  };
  const same = (Object.keys(next) as (keyof Appearance)[]).every((k) => next[k] === snapshot[k]);
  if (!same) snapshot = next;
  return snapshot;
}

function apply(a: Appearance) {
  const d = document.documentElement;
  d.setAttribute("data-theme", a.resolved);
  d.setAttribute("data-accent", a.accent);
  if (a.reduceMotion) d.setAttribute("data-motion", "reduce");
  else d.removeAttribute("data-motion");
}

function subscribe(cb: () => void) {
  const dark = window.matchMedia("(prefers-color-scheme: dark)");
  const onStorage = (e: StorageEvent) => {
    if (e.key && (Object.values(STORAGE) as string[]).includes(e.key)) cb();
  };
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", onStorage);
  dark.addEventListener("change", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", onStorage);
    dark.removeEventListener("change", cb);
  };
}

export function useAppearance(): Appearance {
  return useSyncExternalStore(subscribe, compute, () => SERVER);
}

function set(key: string, value: string) {
  write(key, value);
  window.dispatchEvent(new Event(EVENT));
}
export const setTheme = (t: ThemeChoice) => set(STORAGE.theme, t);
export const setAccent = (a: Accent) => set(STORAGE.accent, a);
export const setSparklines = (on: boolean) => set(STORAGE.sparklines, on ? "1" : "0");
export const setReduceMotion = (on: boolean) => set(STORAGE.reduceMotion, on ? "1" : "0");

/**
 * Keeps <html> in step with the stored choice (other tabs, the OS switching to dark)
 * and tells motion to skip animations when "Reduce motion" is on.
 */
export function AppearanceSync({ children }: { children: React.ReactNode }) {
  const a = useAppearance();
  useEffect(() => {
    // The server snapshot is a placeholder; the inline script already applied the real choice.
    if (a !== SERVER) apply(a);
  }, [a]);
  return <MotionConfig reducedMotion={a.reduceMotion ? "always" : "user"}>{children}</MotionConfig>;
}
