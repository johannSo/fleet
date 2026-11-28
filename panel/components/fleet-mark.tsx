/** The `>_` mark: white tile with a black chevron on chrome, black tile on paper; the underscore is always the accent. */
export function FleetMark({ size = 32, on = "chrome" }: { size?: number; on?: "chrome" | "paper" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="shrink-0">
      <rect width="32" height="32" rx="9" className={on === "chrome" ? "fill-chrome-fg" : "fill-fg"} />
      <path d="M10 11l5 5-5 5" fill="none" className={on === "chrome" ? "stroke-chrome" : "stroke-paper"} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17.5 21.5h5.5" className="stroke-accent" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}
