#!/usr/bin/env node
// Renders the README's images (docs/readme/*.webp) in the panel's light and dark themes.
//
//   node docs/readme/build.mjs [name…]
//
// Needs rsvg-convert (librsvg) and ImageMagick (`magick`, with WebP) on PATH, and the panel's fonts,
// Geist and Geist Mono, installed or reachable through FONTCONFIG_FILE.
// The hero is a mock-up with made-up machines. The shot-* images frame the real screenshots in
// screenshots/ (one per theme), taken from a development panel with a made-up inventory.
import { mkdtempSync, writeFileSync, rmSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = dirname(fileURLToPath(import.meta.url));
const SCALE = 2;

// The tokens from panel/app/globals.css, with the default (blue) accent. `stage` is the backdrop
// behind an illustration: the well colour in light, near-black in dark.
const THEMES = {
  light: {
    name: "light", stage: "#f4f4f5", chrome: "#0a0a0b", chromeRaised: "#1a1a1d", chromeLine: "#26262a", chromeFg: "#f4f4f5", chromeFg3: "#8b8b94",
    paper: "#ffffff", well: "#f4f4f5", well2: "#eaeaec", line: "#e6e6e9", lineStrong: "#d4d4d8",
    fg: "#0a0a0b", fg2: "#3f3f46", fg3: "#6b6b74", fg4: "#a1a1aa",
    accent: "#2f6bff", accentInk: "#ffffff", accentSoft: "#eaf0ff", ok: "#16a34a", warn: "#d97706", bad: "#dc2626", shadow: 0.1,
  },
  dark: {
    name: "dark", stage: "#101012", chrome: "#000000", chromeRaised: "#141416", chromeLine: "#1f1f22", chromeFg: "#f4f4f5", chromeFg3: "#8b8b94",
    paper: "#121214", well: "#1a1a1d", well2: "#232326", line: "#26262a", lineStrong: "#34343a",
    fg: "#f4f4f5", fg2: "#d4d4d8", fg3: "#a1a1aa", fg4: "#6b6b74",
    accent: "#4d82ff", accentInk: "#ffffff", accentSoft: "#16213d", ok: "#22c55e", warn: "#f59e0b", bad: "#f05252", shadow: 0.5,
  },
};

const SANS = "Geist, sans-serif";
const MONO = "'Geist Mono', monospace";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// ---------- primitives ----------

const text = (x, y, s, { size = 14, fill, font = SANS, weight = 400, anchor = "start", ls } = {}) =>
  `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${ls ? ` letter-spacing="${ls}"` : ""}>${esc(s)}</text>`;
const rect = (x, y, w, h, { rx = 0, fill = "none", stroke, sw = 1, opacity } = {}) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}"` : ""}${opacity ? ` opacity="${opacity}"` : ""}/>`;
const circle = (cx, cy, r, fill, extra = "") => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${extra}/>`;

// A bordered box whose 1px line sits inside its edge.
const box = (x, y, w, h, rx, fill, line) => rect(x + 0.5, y + 0.5, w - 1, h - 1, { rx: rx - 0.5, fill, stroke: line });

const defs = (t, w, h) => `<defs>
    <clipPath id="stage"><rect width="${w}" height="${h}" rx="24"/></clipPath>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="18"/></filter>
  </defs>`;

const shadow = (t, x, y, w, h, rx) => `<g filter="url(#soft)">${rect(x, y + 16, w, h, { rx, fill: "#000", opacity: t.shadow })}</g>`;

// The rounded backdrop every illustration sits on.
const backdrop = (t, w, h) => box(0, 0, w, h, 24, t.stage, t.line);

// The panel's `>_` mark (panel/components/fleet-mark.tsx).
function mark(t, x, y, size, on = "paper") {
  const [tile, chevron] = on === "chrome" ? [t.chromeFg, t.chrome] : [t.fg, t.paper];
  return `<g transform="translate(${x} ${y}) scale(${size / 32})">
    <rect width="32" height="32" rx="9" fill="${tile}"/>
    <path d="M10 11l5 5-5 5" fill="none" stroke="${chevron}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M17.5 21.5h5.5" stroke="${t.accent}" stroke-width="2.6" stroke-linecap="round"/>
  </g>`;
}

// ---------- hero ----------

// lucide icons (24×24), as in panel/components/node-icon.tsx and the sidebar.
const ICONS = {
  desktop: `<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8M12 17v4"/>`,
  laptop: `<path d="M18 5a2 2 0 0 1 2 2v8.5a2 2 0 0 0 .2.9l1.1 2.2a1 1 0 0 1-.9 1.4H3.6a1 1 0 0 1-.9-1.4l1.1-2.2a2 2 0 0 0 .2-.9V7a2 2 0 0 1 2-2z"/><path d="M20 16H4"/>`,
  board: `<rect width="18" height="18" x="3" y="3" rx="2"/><rect width="8" height="8" x="8" y="8" rx="1"/>`,
  cloud: `<path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9Z"/>`,
  drive: `<path d="M22 12H2M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1zM6 16h0M10 16h0"/>`,
  grid: `<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>`,
  globe: `<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20"/>`,
  sparkles: `<path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3z"/>`,
  puzzle: `<path d="M4 7h4a2.5 2.5 0 1 1 5 0h4v4a2.5 2.5 0 1 1 0 5v4H4z"/>`,
  activity: `<path d="M22 12h-2.5a2 2 0 0 0-1.9 1.5l-2.4 8.3a.25.25 0 0 1-.4 0L9.2 2.2a.25.25 0 0 0-.4 0l-2.4 8.3A2 2 0 0 1 4.5 12H2"/>`,
};
const icon = (name, x, y, size, stroke, sw = 2) =>
  `<g transform="translate(${x} ${y}) scale(${size / 24})" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</g>`;

const MACHINES = [
  { name: "homeserver", icon: "desktop", os: "Debian 13", cpu: 0.18, mem: 0.46, disk: 0.62, up: "42d 3h", temp: "47°C", count: 4 },
  { name: "workstation", icon: "desktop", os: "Arch Linux", cpu: 0.57, mem: 0.41, disk: 0.48, up: "3d 5h", temp: "58°C", count: 12 },
  { name: "thinkpad", icon: "laptop", os: "Fedora 43", offline: true, ssh: "ssh me@192.168.1.31" },
  { name: "rpi-5", icon: "board", os: "Raspberry Pi OS", cpu: 0.11, mem: 0.38, disk: 0.57, up: "9d 2h", temp: "52°C" },
  { name: "vps-fra1", icon: "cloud", os: "Ubuntu 24.04", cpu: 0.09, mem: 0.52, disk: 0.34, up: "128d", temp: "2 vCPU" },
  { name: "nas", icon: "drive", os: "Debian 12", cpu: 0.06, mem: 0.22, disk: 0.91, up: "63d 7h", temp: "41°C" },
];

function pillButton(t, x, y, w, label, { fill = t.paper, fg = t.fg, line = t.lineStrong } = {}) {
  return box(x, y, w, 28, 14, fill, line) + text(x + w / 2, y + 18.2, label, { size: 11.5, fill: fg, weight: 500, anchor: "middle" });
}

// The bubbly card: a small header on top, the content pressed into a well 6px in from the edge.
function machineCard(t, x, y, w, h, m) {
  const on = !m.offline;
  let s = box(x, y, w, h, 18, t.paper, t.line);
  s += circle(x + 29, y + 29, 14.5, t.well, `stroke="${t.line}"`) + icon(m.icon, x + 22.5, y + 22.5, 13, t.fg2);
  s += text(x + 52, y + 27, m.name, { size: 13.5, fill: on ? t.fg : t.fg3, font: MONO, weight: 600 });
  s += text(x + 52, y + 42, m.os, { size: 10.5, fill: t.fg3 });
  const label = on ? "Online" : "Offline", pw = on ? 58 : 59, color = on ? t.ok : t.fg3;
  s += rect(x + w - pw - 14, y + 18, pw, 20, { rx: 10, fill: color, opacity: 0.13 }) + circle(x + w - pw - 3, y + 28, 2.8, on ? t.ok : t.bad) + text(x + w - pw + 4, y + 31.8, label, { size: 10.5, fill: color, weight: 500 });
  const wx = x + 7, wy = y + 55, ww = w - 14, wh = h - 62;
  s += box(wx, wy, ww, wh, 12, t.well, t.line);
  if (!on) {
    s += text(wx + 14, wy + 26, "Unreachable · last seen 2h ago", { size: 11.5, fill: t.fg2 });
    s += pillButton(t, wx + 12, wy + 40, 62, "Wake", { fill: t.accent, fg: t.accentInk, line: t.accent }) + pillButton(t, wx + 80, wy + 40, 62, "Retry");
    s += text(wx + 14, wy + wh - 14, m.ssh, { size: 10.5, fill: t.fg3, font: MONO });
    return s;
  }
  const cw = ww / 3;
  for (const [i, [l, v]] of [["CPU", m.cpu], ["Memory", m.mem], ["Disk /", m.disk]].entries()) {
    const cx = wx + i * cw;
    if (i) s += `<path d="M${cx} ${wy + 1}v${wh - 33}" stroke="${t.line}"/>`;
    s += text(cx + 12, wy + 20, l, { size: 10.5, fill: t.fg2 });
    s += text(cx + 12, wy + 43, `${Math.round(v * 100)}%`, { size: 19, fill: t.fg, weight: 600, ls: -0.6 });
    s += rect(cx + 12, wy + 54, cw - 24, 4, { rx: 2, fill: t.well2 }) + rect(cx + 12, wy + 54, Math.max(4, (cw - 24) * v), 4, { rx: 2, fill: v >= 0.9 ? t.bad : v >= 0.8 ? t.warn : t.accent });
  }
  s += `<path d="M${wx + 1} ${wy + wh - 32}h${ww - 2}" stroke="${t.line}"/>`;
  s += `<text x="${wx + 12}" y="${wy + wh - 12}" font-family="${SANS}" font-size="10.5" fill="${t.fg3}" xml:space="preserve">up <tspan fill="${t.fg}" font-weight="500">${m.up}</tspan>    <tspan fill="${t.fg}" font-weight="500">${m.temp}</tspan></text>`;
  return s;
}

function sidebar(t, x, y) {
  let s = mark(t, x + 16, y + 16, 26, "chrome") + text(x + 52, y + 34, "Fleet", { size: 14, fill: t.chromeFg, weight: 600 });
  const items = [["Overview", "grid"], ["Network", "globe"], ["AI proxy", "sparkles"], ["Claude skill", "puzzle"], ["Activity", "activity"]];
  items.forEach(([label, ic], i) => {
    const iy = y + 62 + i * 33;
    if (!i) s += rect(x + 10, iy, 172, 30, { rx: 9, fill: t.chromeRaised });
    s += icon(ic, x + 21, iy + 8, 14, i ? t.chromeFg3 : t.chromeFg) + text(x + 45, iy + 19.5, label, { size: 12.5, fill: i ? t.chromeFg3 : t.chromeFg, weight: 500 });
  });
  s += text(x + 20, y + 254, "MACHINES", { size: 9.5, fill: t.chromeFg3, weight: 600, ls: 0.9 }) + text(x + 180, y + 254, "5 of 6 online", { size: 10.5, fill: t.chromeFg3, anchor: "end" });
  MACHINES.forEach((m, i) => {
    const iy = y + 282 + i * 30;
    s += circle(x + 24, iy - 4, 3, m.offline ? t.bad : t.ok) + text(x + 38, iy, m.name, { size: 12, fill: m.offline ? t.chromeFg3 : t.chromeFg, font: MONO, weight: 500 });
    if (m.count) s += rect(x + 156, iy - 13, 24, 18, { rx: 9, fill: t.accentSoft }) + text(x + 168, iy, m.count, { size: 10.5, fill: t.accent, weight: 600, anchor: "middle" });
  });
  return s;
}

function hero(t) {
  const W = 1280, H = 720;
  let s = backdrop(t, W, H);
  s += mark(t, 503, 60, 68) + text(590, 118, "Fleet", { size: 70, fill: t.fg, weight: 600, ls: -3 });
  s += text(W / 2, 174, "A control panel for the computers you run.", { size: 24, fill: t.fg2, weight: 500, anchor: "middle", ls: -0.4 });
  s += text(W / 2, 208, "ssh  ·  fleet-agent  ·  terminal  ·  wake-on-lan  ·  ai proxy  ·  claude skill", { size: 13, fill: t.fg3, font: MONO, anchor: "middle" });

  // The panel: black chrome holding the sidebar, and the page as a paper sheet. It runs off the bottom.
  const x = 100, y = 248, w = 1080, h = 560;
  s += `<g clip-path="url(#stage)">${shadow(t, x, y, w, h, 22)}${box(x, y, w, h, 22, t.chrome, t.name === "dark" ? t.line : t.chrome)}${sidebar(t, x, y)}`;
  const px = x + 192, pw = w - 200;
  s += box(px, y + 8, pw, h, 18, t.paper, t.name === "dark" ? t.line : t.paper);
  s += text(px + 24, y + 50, "Overview", { size: 23, fill: t.fg, weight: 600, ls: -0.7 });
  s += circle(px + 148, y + 43, 3, t.ok) + text(px + 157, y + 47, "5 online", { size: 12, fill: t.fg3 }) + circle(px + 220, y + 43, 3, t.bad) + text(px + 229, y + 47, "1 unreachable", { size: 12, fill: t.fg3 });
  s += rect(px + pw - 180, y + 26, 156, 32, { rx: 16, fill: t.accent }) + text(px + pw - 164, y + 46.5, "Update machines", { size: 12, fill: t.accentInk, weight: 500 });
  s += rect(px + pw - 62, y + 33, 28, 18, { rx: 9, fill: "#ffffff", opacity: 0.22 }) + text(px + pw - 48, y + 46, "16", { size: 10.5, fill: t.accentInk, weight: 600, anchor: "middle" });
  const gap = 14, cw = (pw - 48 - gap * 2) / 3, ch = 174;
  MACHINES.forEach((m, i) => (s += machineCard(t, px + 24 + (i % 3) * (cw + gap), y + 78 + Math.floor(i / 3) * (ch + gap), cw, ch, m)));
  s += `</g>` + rect(0.5, 0.5, W - 1, H - 1, { rx: 23.5, stroke: t.line });
  return { W, H, s };
}

// ---------- screenshots ----------

// Real screenshots (docs/readme/screenshots/<name>-<theme>.webp): 1440×900 at 2×, phones 393×852 at 3×.
const SHOTS = {
  overview: [1440, 900], node: [1440, 900], terminal: [1440, 900], update: [1440, 900], palette: [1440, 900],
  "mobile-overview": [393, 852], "mobile-node": [393, 852],
};
function shotImg(t, name, x, y, w, h, crop, rx) {
  const id = `clip-${name}`;
  return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/></clipPath>
    <g clip-path="url(#${id})"><svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${crop.join(" ")}" preserveAspectRatio="xMidYMid slice">
      <image href="${name}-${t.name}.png" x="0" y="0" width="${SHOTS[name][0]}" height="${SHOTS[name][1]}"/>
    </svg></g>`;
}
const framed = (t, x, y, w, h, name, crop, rx = 16) =>
  shadow(t, x, y, w, h, rx) + shotImg(t, name, x, y, w, h, crop, rx) + rect(x + 0.5, y + 0.5, w - 1, h - 1, { rx: rx - 0.5, stroke: t.name === "dark" ? t.lineStrong : t.chrome });

const screenshot = (name) => (t) => {
  const W = 1280, w = 1168, h = 730, H = h + 112;
  return { W, H, s: backdrop(t, W, H) + framed(t, 56, 52, w, h, name, [0, 0, 1440, 900]), assets: [name] };
};

function dialogs(t) {
  const W = 1280, H = 680;
  const s = backdrop(t, W, H) + framed(t, 48, 56, 576, 560, "update", [404, 73, 632, 614]) + framed(t, 656, 56, 576, 560, "palette", [404, 97, 632, 614]);
  return { W, H, s, assets: ["update", "palette"] };
}

function phones(t) {
  const W = 1280, H = 740, iw = 290, ih = Math.round((iw * 852) / 393);
  let s = backdrop(t, W, H);
  for (const [i, name] of ["mobile-overview", "mobile-node"].entries()) {
    const x = 330 + i * 330, y = 54;
    s += shadow(t, x - 9, y - 9, iw + 18, ih + 18, 44) + box(x - 9, y - 9, iw + 18, ih + 18, 44, t.chrome, t.name === "dark" ? t.lineStrong : t.chrome);
    s += shotImg(t, name, x, y, iw, ih, [0, 0, 393, 852], 35);
  }
  return { W, H, s, assets: ["mobile-overview", "mobile-node"] };
}

// ---------- headings and buttons ----------

// One line of display type: ink, then the last words in grey. Trimmed to its own size.
function heading(t, plain, rest) {
  const size = 54, W = Math.ceil((plain.length + rest.length) * size * 0.62 + 80), H = 100;
  const s = `<text x="10" y="70" font-family="${SANS}" font-size="${size}" font-weight="600" letter-spacing="-2.2" xml:space="preserve"><tspan fill="${t.fg}">${esc(plain)}</tspan><tspan fill="${t.fg4}">${esc(rest)}</tspan></text>`;
  return { W, H, s, trim: true };
}

function button(t, label, glyph, width, primary) {
  const fg = primary ? t.accentInk : t.fg;
  const glyphs = {
    term: `<path d="M-7 -6l6 6-6 6M2 7h7"/>`,
    book: `<path d="M-9 -8h6a3 3 0 0 1 3 3v14a2.5 2.5 0 0 0-2.5-2.5h-6.5zM9 -8h-6a3 3 0 0 0-3 3v14a2.5 2.5 0 0 1 2.5-2.5h6.5z"/>`,
    agent: `<circle r="1.6" fill="${fg}"/><path d="M-5 -5a7 7 0 0 0 0 10M5 -5a7 7 0 0 1 0 10M-8.5 -8.5a12 12 0 0 0 0 17M8.5 -8.5a12 12 0 0 1 0 17"/>`,
  };
  const s = `${primary ? rect(0, 0, width, 56, { rx: 28, fill: t.accent }) : box(0, 0, width, 56, 28, t.paper, t.lineStrong)}
    <g transform="translate(34 28)" fill="none" stroke="${fg}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${glyphs[glyph]}</g>
    ${text(56, 34.5, label, { size: 18, fill: fg, weight: 500, ls: -0.2 })}`;
  return { W: width, H: 56, s };
}

// ---------- render ----------

const IMAGES = {
  hero,
  "shot-overview": screenshot("overview"),
  "shot-node": screenshot("node"),
  "shot-terminal": screenshot("terminal"),
  "shot-dialogs": dialogs,
  "shot-phones": phones,
  "heading-glance": (t) => heading(t, "Health and action, ", "side by side"),
  "heading-everything": (t) => heading(t, "One panel, ", "every job"),
  "heading-network": (t) => heading(t, "Your network, ", "your rules"),
  "heading-hood": (t) => heading(t, "Under the ", "hood"),
  "heading-answers": (t) => heading(t, "Straight ", "answers"),
  "heading-get": (t) => heading(t, "Get ", "Fleet"),
  "heading-build": (t) => heading(t, "Hack ", "on it"),
  "button-docker": (t) => button(t, "Run it in Docker", "term", 216, true),
  "button-docs": (t) => button(t, "Read the docs", "book", 196, false),
  "button-agent": (t) => button(t, "fleet-agent", "agent", 174, false),
};

const tmp = mkdtempSync(join(tmpdir(), "fleet-readme-"));
const only = process.argv.slice(2);
try {
  for (const [name, make] of Object.entries(IMAGES)) {
    if (only.length && !only.some((o) => name.startsWith(o))) continue;
    for (const [mode, t] of Object.entries(THEMES)) {
      const { W, H, s, trim, assets = [] } = make(t);
      for (const a of assets) execFileSync("magick", [join(OUT, "screenshots", `${a}-${mode}.webp`), join(tmp, `${a}-${mode}.png`)]);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${defs(t, W, H)}${s}</svg>`;
      const base = join(tmp, `${name}-${mode}`);
      writeFileSync(`${base}.svg`, svg);
      execFileSync("rsvg-convert", ["-z", String(SCALE), "-o", `${base}.png`, `${base}.svg`]);
      if (trim) execFileSync("magick", [`${base}.png`, "-trim", "+repage", `${base}.png`]);
      execFileSync("magick", [`${base}.png`, "-quality", "92", "-define", "webp:alpha-quality=100", "-define", "webp:method=6", join(OUT, `${name}-${mode}.webp`)]);
      const dims = execFileSync("magick", ["identify", "-format", "%wx%h", `${base}.png`]).toString();
      console.log(`${name}-${mode}.webp  ${dims}`);
    }
  }
} finally {
  if (process.env.KEEP_SVG) console.log("svgs in", tmp, readdirSync(tmp).length);
  else rmSync(tmp, { recursive: true, force: true });
}
