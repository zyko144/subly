import { useState } from "react";

/** Catalog logo when available, otherwise a coloured initial. */
export default function ServiceLogo({ name, src, size = 40 }: { name: string; src?: string | null; size?: number }) {
  const [failed, setFailed] = useState(false);
  const hue = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  const style = { width: size, height: size };

  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        style={style}
        onError={() => setFailed(true)}
        className="shrink-0 rounded-xl bg-white object-contain p-1.5"
      />
    );
  }
  return (
    <div
      style={{ ...style, backgroundColor: `hsl(${hue} 55% 35%)` }}
      className="flex shrink-0 items-center justify-center rounded-xl font-semibold text-white"
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </div>
  );
}
