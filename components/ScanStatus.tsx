import { formatDateTime } from '@/lib/format';
import type { ScanStatus as Status } from '@/lib/scan/job';
import { cn } from '@/lib/utils';

/** Laufender bzw. letzter Einlesestand als Pill; Fehler zeigt die Kopfleiste darunter als Alert. */
export function ScanStatus({ status, className }: { status: Status | null; className?: string }) {
  if (status?.state === 'running') {
    return (
      <p
        className={cn(
          'inline-flex w-fit items-center gap-2 rounded-full bg-accent px-3 py-1.5 text-[13px] font-medium text-primary',
          className,
        )}
      >
        <span className="size-2 animate-pulse rounded-full bg-primary" />
        Einlesen … {status.done}/{status.total}
      </p>
    );
  }
  if (status?.state === 'done' && status.finishedAt) {
    return (
      <p className={cn('truncate text-[13px] text-muted-foreground', className)}>
        Zuletzt eingelesen {formatDateTime(status.finishedAt)}
      </p>
    );
  }
  return null;
}
