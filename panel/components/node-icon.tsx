import clsx from "clsx";
import { Box, CircuitBoard, Cloud, HardDrive, Laptop, Monitor, Server } from "lucide-react";
import type { NodeKind } from "@/lib/types";

const ICONS: Record<NodeKind, typeof Monitor> = {
  desktop: Monitor,
  laptop: Laptop,
  server: Server,
  vps: Cloud,
  "raspberry-pi": CircuitBoard,
  nas: HardDrive,
  other: Box,
};

/** The machine's kind in a round tile (well styling with a small inset shadow). */
export function NodeIcon({ kind, size = 36, dim }: { kind: NodeKind; size?: number; dim?: boolean }) {
  const Icon = ICONS[kind] ?? Box;
  return (
    <div className={clsx("tile transition-opacity", dim && "text-fg-3")} style={{ width: size, height: size }}>
      <Icon size={Math.round(size * 0.45)} strokeWidth={1.8} />
    </div>
  );
}

export function kindLabel(kind: NodeKind): string {
  return kind === "raspberry-pi" ? "Raspberry Pi" : kind === "vps" ? "VPS" : kind === "nas" ? "NAS" : kind[0].toUpperCase() + kind.slice(1);
}
