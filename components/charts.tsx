"use client";

import { useMemo } from "react";

/* ── MiniBar chart ────────────────────────────────── */

interface MiniBarProps {
  data: number[];
  color?: string;
  height?: number;
}

export function MiniBar({ data, color = "#c9a84c", height = 48 }: MiniBarProps) {
  const max = useMemo(() => Math.max(1, ...data), [data]);

  if (data.length === 0) {
    return <div className="mb-skeleton rounded" style={{ height }} aria-hidden="true" />;
  }

  return (
    <div className="flex items-end gap-[3px]" style={{ height }}>
      {data.map((v, i) => (
        <div
          key={i}
          className="flex-1 rounded-t"
          style={{
            height: `${(v / max) * 100}%`,
            background:
              i === data.length - 1 ? color : `color-mix(in srgb, ${color} 27%, transparent)`,
            minHeight: 3,
          }}
        />
      ))}
    </div>
  );
}

/* ── Sparkline ────────────────────────────────────── */

interface SparklineProps {
  data: number[];
  color?: string;
  h?: number;
  w?: number;
  fitContainer?: boolean;
}

export function Sparkline({
  data,
  color = "#c9a84c",
  h = 48,
  w = 120,
  fitContainer = false,
}: SparklineProps) {
  const line = useMemo(() => {
    if (data.length < 2) return null;
    const max = Math.max(...data);
    const min = Math.min(...data);
    const range = max - min || 1;
    const pts = data
      .map(
        (v, i) =>
          `${(i / (data.length - 1)) * w},${h - ((v - min) / range) * (h - 6) - 3}`
      )
      .join(" ");
    const lastY = h - ((data[data.length - 1] - min) / range) * (h - 6) - 3;
    return { pts, lastY };
  }, [data, h, w]);

  if (!line) {
    return (
      <div
        className="mb-skeleton rounded"
        style={{ height: h, width: fitContainer ? "100%" : w }}
        aria-hidden="true"
      />
    );
  }

  return (
    <svg
      width={fitContainer ? "100%" : w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      style={{ overflow: "hidden" }}
    >
      <polyline
        points={line.pts}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <circle cx={w - 3} cy={line.lastY} r={3} fill={color} />
    </svg>
  );
}

/* ── Donut chart ──────────────────────────────────── */

interface DonutProps {
  pct: number;
  color?: string;
  size?: number;
}

export function Donut({ pct, color = "#c9a84c", size = 64 }: DonutProps) {
  const r = 24;
  const circ = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64">
      <circle
        cx={32}
        cy={32}
        r={r}
        fill="none"
        stroke="#2a2a2e"
        strokeWidth={6}
      />
      <circle
        cx={32}
        cy={32}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={6}
        strokeDasharray={`${(pct / 100) * circ} ${circ}`}
        strokeLinecap="round"
        transform="rotate(-90 32 32)"
      />
      <text
        x={32}
        y={36}
        textAnchor="middle"
        fill={color}
        fontSize={13}
        fontFamily="DM Mono, monospace"
      >
        {pct}%
      </text>
    </svg>
  );
}
