"use client";

import type { AnalyticsExecutionResult } from "@/lib/types";

interface AnalysisChartProps {
  result: AnalyticsExecutionResult;
  color?: string;
}

function toPoints(values: number[], h: number, w: number): string {
  const max = Math.max(1, ...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  return values
    .map((v, i) => {
      const x = values.length === 1 ? 0 : (i / (values.length - 1)) * w;
      const y = h - ((v - min) / range) * (h - 8) - 4;
      return `${x},${y}`;
    })
    .join(" ");
}

export function AnalysisChart({ result, color = "#c9a84c" }: AnalysisChartProps) {
  const firstSeries = result.series[0] ?? { name: "Serie", points: [] };
  const values = firstSeries.points.map((p) => p.y);

  if (firstSeries.points.length === 0) {
    return <div className="py-5 text-center text-xs text-mb-text-muted">Sem dados para este período.</div>;
  }

  if (result.chartType === "donut") {
    const total = Math.max(1, values.reduce((acc, n) => acc + n, 0));
    const size = 80;
    const r = 26;
    const circumference = 2 * Math.PI * r;
    const circles = firstSeries.points.map((point, i) => {
      const ratio = point.y / total;
      const prior = firstSeries.points
        .slice(0, i)
        .reduce((acc, p) => acc + p.y / total, 0);
      const dash = `${ratio * circumference} ${circumference}`;
      const dashOffset = -(prior * circumference);
      return {
        key: `${point.x}-${i}`,
        stroke: i % 2 === 0 ? color : "#4caf82",
        dash,
        dashOffset,
      };
    });

    return (
      <div className="flex items-center gap-4">
        <svg width={size} height={size} viewBox="0 0 64 64">
          {circles.map((circle) => (
            <circle
              key={circle.key}
              cx={32}
              cy={32}
              r={r}
              fill="none"
              strokeWidth={8}
              stroke={circle.stroke}
              strokeDasharray={circle.dash}
              strokeDashoffset={circle.dashOffset}
              transform="rotate(-90 32 32)"
              strokeLinecap="butt"
            />
          ))}
        </svg>
        <div className="flex flex-col gap-1">
          {firstSeries.points.map((point, i) => (
            <div key={`${point.x}-${i}`} className="text-xs text-mb-text-muted">
              {point.x}: <span className="text-mb-text">{point.y}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (result.chartType === "bar") {
    const max = Math.max(1, ...values);
    return (
      <div className="flex items-end gap-1" style={{ height: 80 }}>
        {firstSeries.points.map((point, i) => (
          <div key={`${point.x}-${i}`} className="flex-1" title={`${point.x}: ${point.y}`}>
            <div
              className="w-full rounded-t"
              style={{
                height: `${(point.y / max) * 100}%`,
                minHeight: 3,
                background: color,
                opacity: 0.85,
              }}
            />
          </div>
        ))}
      </div>
    );
  }

  if (result.chartType === "scatter") {
    const w = 220;
    const h = 90;
    const max = Math.max(1, ...values);
    return (
      <svg width="100%" viewBox={`0 0 ${w} ${h}`}>
        {firstSeries.points.map((point, i) => {
          const x = firstSeries.points.length === 1 ? 6 : (i / (firstSeries.points.length - 1)) * (w - 12) + 6;
          const y = h - (point.y / max) * (h - 12) - 6;
          return <circle key={`${point.x}-${i}`} cx={x} cy={y} r={3.5} fill={color} />;
        })}
      </svg>
    );
  }

  const w = 220;
  const h = 90;
  const points = toPoints(values, h, w);

  if (result.chartType === "area") {
    const areaPoints = `${points} ${w},${h} 0,${h}`;
    return (
      <svg width="100%" viewBox={`0 0 ${w} ${h}`}>
        <polygon points={areaPoints} fill={`color-mix(in srgb, ${color} 22%, transparent)`} />
        <polyline points={points} fill="none" stroke={color} strokeWidth={2} />
      </svg>
    );
  }

  return (
    <svg width="100%" viewBox={`0 0 ${w} ${h}`}>
      <polyline points={points} fill="none" stroke={color} strokeWidth={2} />
    </svg>
  );
}
