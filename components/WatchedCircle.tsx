import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Leerer Kreis bzw. grüner Kreis mit Haken (dann mit Label „gesehen“). */
export function WatchedCircle({ watched, className }: { watched: boolean; className?: string }) {
  return watched ? (
    <span
      role="img"
      aria-label="gesehen"
      className={cn('grid size-6 place-items-center rounded-full bg-done text-white', className)}
    >
      <Check className="size-3.5" strokeWidth={3.5} />
    </span>
  ) : (
    <span className={cn('size-6 rounded-full border-2 border-black/15', className)} />
  );
}
