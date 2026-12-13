import { Check } from 'lucide-react';
import { RingArc } from '@/components/RingArc';
import { cn } from '@/lib/utils';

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
      <RingArc
        fraction={pct / 100}
        fill="white"
        trackClass="stroke-primary/15"
        arcClass={done ? 'stroke-done' : 'stroke-primary'}
      />
      {done ? (
        <Check className="relative size-4 text-done" strokeWidth={3} />
      ) : (
        <span className="relative text-[11px] font-semibold">{pct}%</span>
      )}
    </div>
  );
}
