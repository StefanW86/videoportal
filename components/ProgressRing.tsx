import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

const R = 18;
const C = 2 * Math.PI * R;

/** Fortschrittsring 42 px; vollständig: grüner Ring mit Haken. */
export function ProgressRing({ value, className }: { value: number; className?: string }) {
  const pct = Math.round(value);
  const done = pct >= 100;
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={`${pct} % gesehen`}
      className={cn('relative grid size-[42px] shrink-0 place-items-center', className)}
    >
      <svg viewBox="0 0 42 42" className="absolute inset-0 -rotate-90">
        <circle cx="21" cy="21" r={R} fill="white" strokeWidth="4" className="stroke-primary/15" />
        <circle
          cx="21"
          cy="21"
          r={R}
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - Math.min(pct, 100) / 100)}
          className={done ? 'stroke-done' : 'stroke-primary'}
        />
      </svg>
      {done ? (
        <Check className="relative size-4 text-done" strokeWidth={3} />
      ) : (
        <span className="relative text-[11px] font-semibold">{pct}%</span>
      )}
    </div>
  );
}
