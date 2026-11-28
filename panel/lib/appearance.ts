/**
 * Appearance: theme and accent colour, saved per device in localStorage and applied as
 * data-theme / data-accent on <html> (see app/globals.css).
 *
 * The defaults below are the designer's recommendation and not confirmed by the owner yet:
 * change them here and nowhere else.
 */

export const THEMES = ["light", "dark", "system"] as const;
export type ThemeChoice = (typeof THEMES)[number];

export const ACCENTS = ["blue", "green", "orange", "violet", "pink", "mono"] as const;
export type Accent = (typeof ACCENTS)[number];

/** What a new device starts with. */
export const DEFAULT_THEME: ThemeChoice = "system";
/** Used by "Match system" when the browser reports no preference. */
export const FALLBACK_THEME: "light" | "dark" = "light";
export const DEFAULT_ACCENT: Accent = "blue";
/** Interface switches in Settings › Appearance. */
export const DEFAULT_SPARKLINES = false;
export const DEFAULT_REDUCE_MOTION = false;

export const STORAGE = {
  theme: "fleet.theme",
  accent: "fleet.accent",
  sparklines: "fleet.sparklines",
  reduceMotion: "fleet.reduceMotion",
} as const;

/** Chrome colour behind the status bar on phones (same in both themes, near enough). */
export const THEME_COLOR = "#0a0a0b";

/**
 * Runs inline in <head> before first paint, so the page never flashes the wrong theme.
 * Keep it dependency-free: it's stringified.
 */
export const APPEARANCE_SCRIPT = `(function(){try{
var d=document.documentElement,s=localStorage;
var t=s.getItem(${JSON.stringify(STORAGE.theme)})||${JSON.stringify(DEFAULT_THEME)};
var a=s.getItem(${JSON.stringify(STORAGE.accent)})||${JSON.stringify(DEFAULT_ACCENT)};
if(${JSON.stringify(ACCENTS)}.indexOf(a)<0)a=${JSON.stringify(DEFAULT_ACCENT)};
if(t!=="light"&&t!=="dark"){var m=window.matchMedia;t=m&&m("(prefers-color-scheme: dark)").matches?"dark":m&&m("(prefers-color-scheme: light)").matches?"light":${JSON.stringify(FALLBACK_THEME)};}
d.setAttribute("data-theme",t);d.setAttribute("data-accent",a);
if(s.getItem(${JSON.stringify(STORAGE.reduceMotion)})==="1")d.setAttribute("data-motion","reduce");
}catch(e){document.documentElement.setAttribute("data-theme",${JSON.stringify(FALLBACK_THEME)});document.documentElement.setAttribute("data-accent",${JSON.stringify(DEFAULT_ACCENT)});}})();`;
