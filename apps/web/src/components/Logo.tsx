/** Subly "S" mark, with optional wordmark. */
export default function Logo({ size = 32, word = false }: { size?: number; word?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg width={size} height={size} viewBox="100 110 320 300" aria-hidden="true">
        <defs>
          <linearGradient id="subly-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#5b9bff" />
            <stop offset="1" stopColor="#1450d6" />
          </linearGradient>
        </defs>
        <path
          d="M372 132H214c-46 0-80 30-80 72s34 70 80 70h86c16 0 26 9 26 22s-10 22-26 22H134l-24 62h190c52 0 92-34 92-84 0-48-36-80-88-80h-82c-14 0-22-7-22-17s8-17 22-17h126z"
          fill="url(#subly-g)"
          transform="skewX(-8) translate(30 0)"
        />
      </svg>
      {word && <span className="text-xl font-bold tracking-tight">Subly</span>}
    </span>
  );
}
