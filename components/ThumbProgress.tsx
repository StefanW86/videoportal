import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

/** Weißer Positionsbalken über einem Vorschaubild. */
export function ThumbProgress({
  position,
  duration,
  className,
}: {
  position: number;
  duration: number;
  className?: string;
}) {
  return (
    <Progress
      value={(position / duration) * 100}
      className={cn('w-auto bg-white/40 *:data-[slot=progress-indicator]:bg-white', className)}
    />
  );
}
