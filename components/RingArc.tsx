const R = 35;
const C = 2 * Math.PI * R;

/** Kreisbogen ab 12 Uhr für `fraction` (0–1) über einer Spur; Farben per `currentColor`-Klassen. */
export function RingArc({
  fraction,
  trackClass,
  arcClass,
  fill = 'none',
}: {
  fraction: number;
  trackClass: string;
  arcClass: string;
  fill?: string;
}) {
  return (
    <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90">
      <circle cx="40" cy="40" r={R} fill={fill} strokeWidth="7" className={trackClass} />
      <circle
        cx="40"
        cy="40"
        r={R}
        fill="none"
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray={C}
        strokeDashoffset={C * (1 - Math.min(fraction, 1))}
        className={arcClass}
      />
    </svg>
  );
}
