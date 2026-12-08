import { useState } from "react";

/** Brand logo on a dark tile, or a coloured initial when no logo is available. */
export default function ServiceLogo({ name, src, size = 44 }: { name: string; src?: string | null; size?: number }) {
  const [failed, setFailed] = useState(false);
  const hue = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  const style = { width: size, height: size };

  if (src && !failed) {
    return (
      <span style={style} className="flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-raised">
        <img src={src} alt="" onError={() => setFailed(true)} className="h-[62%] w-[62%] object-contain" />
      </span>
    );
  }
  return (
    <span
      style={{ ...style, background: `linear-gradient(135deg, hsl(${hue} 70% 45%), hsl(${(hue + 30) % 360} 70% 30%))` }}
      className="flex shrink-0 items-center justify-center rounded-xl text-lg font-bold text-white"
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}
