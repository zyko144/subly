import { useId } from "react";

export const CATEGORY_COLORS = ["#2f7bff", "#a35cff", "#2bd17e", "#f5b83d", "#ff6b8b", "#22d3ee", "#8a97b3"];

/** Smooth area line with the last point highlighted. `labels` sit under the points. */
export function AreaChart({ values, labels, height = 110 }: { values: number[]; labels: string[]; height?: number }) {
  const id = useId().replace(/:/g, "");
  const W = 300;
  const H = height;
  const pad = { top: 12, bottom: 22, x: 6 };
  const max = Math.max(...values, 1);
  const min = Math.min(...values);
  const span = max - min || max || 1;
  const x = (i: number) => pad.x + (i / Math.max(values.length - 1, 1)) * (W - pad.x * 2);
  const y = (v: number) => pad.top + (1 - (v - min * 0.9) / (span + min * 0.1)) * (H - pad.top - pad.bottom);
  const pts = values.map((v, i) => [x(i), y(v)] as const);

  // Catmull-Rom → cubic Bézier for a smooth curve.
  const line = pts
    .map(([px, py], i) => {
      if (i === 0) return `M${px},${py}`;
      const p0 = i > 1 ? pts[i - 2] : pts[i - 1];
      const p1 = pts[i - 1];
      const p3 = pts[i + 1] ?? pts[i];
      // Control points are clamped so the curve never dips under the baseline or above the top.
      const clampY = (v: number) => Math.min(Math.max(v, pad.top), H - pad.bottom);
      const c1 = [p1[0] + (px - p0[0]) / 6, clampY(p1[1] + (py - p0[1]) / 6)];
      const c2 = [px - (p3[0] - p1[0]) / 6, clampY(py - (p3[1] - p1[1]) / 6)];
      return `C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${px},${py}`;
    })
    .join(" ");
  const last = pts.at(-1)!;
  const area = `${line} L${last[0]},${H - pad.bottom} L${pts[0][0]},${H - pad.bottom} Z`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Évolution">
      <defs>
        <linearGradient id={`fill-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2f7bff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#2f7bff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#fill-${id})`} />
      <path d={line} fill="none" stroke="#3d86ff" strokeWidth="2.5" strokeLinecap="round" />
      <line x1={last[0]} x2={last[0]} y1={last[1]} y2={H - pad.bottom} stroke="#3d86ff" strokeOpacity="0.5" strokeDasharray="3 3" />
      <circle cx={last[0]} cy={last[1]} r="5" fill="#04070f" stroke="#6ea4ff" strokeWidth="2.5" />
      {labels.map((l, i) => (
        <text key={l + i} x={x(i)} y={H - 5} textAnchor={i === 0 ? "start" : i === labels.length - 1 ? "end" : "middle"} fontSize="10" fill="#8a97b3">
          {l}
        </text>
      ))}
    </svg>
  );
}

/** Donut chart from shares (any positive numbers). */
export function Donut({ values, size = 120, stroke = 18 }: { values: number[]; size?: number; stroke?: number }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const total = values.reduce((a, b) => a + b, 0) || 1;
  const gap = values.length > 1 ? 3 : 0;
  let offset = 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0 -rotate-90" aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1c2740" strokeWidth={stroke} />
      {values.map((v, i) => {
        const len = Math.max((v / total) * c - gap, 0.5);
        const el = (
          <circle
            key={i}
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={CATEGORY_COLORS[i % CATEGORY_COLORS.length]}
            strokeWidth={stroke}
            strokeDasharray={`${len} ${c - len}`}
            strokeDashoffset={-offset}
          />
        );
        offset += (v / total) * c;
        return el;
      })}
    </svg>
  );
}

/** Vertical bars with value labels, last bar highlighted. */
export function BarChart({ values, labels, format }: { values: number[]; labels: string[]; format: (v: number) => string }) {
  const max = Math.max(...values, 1);
  return (
    <div className="flex h-44 items-end gap-2">
      {values.map((v, i) => {
        const current = i === values.length - 1;
        return (
          <div key={labels[i]} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <span className={`text-[10px] tabular-nums ${current ? "text-white" : "text-muted"}`}>{format(v)}</span>
            <div
              className={`w-full rounded-t-lg ${current ? "bg-gradient-to-t from-accent-deep to-accent-soft" : "bg-raised"}`}
              style={{ height: `${Math.max((v / max) * 100, 3)}%` }}
            />
            <span className="text-[11px] text-muted">{labels[i]}</span>
          </div>
        );
      })}
    </div>
  );
}
