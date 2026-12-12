import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { formatDateTime } from '@/lib/format';
import type { ScanStatus as Status } from '@/lib/scan/job';

export function ScanStatus({ status, className }: { status: Status | null; className?: string }) {
  if (status?.state === 'running') {
    return (
      <div className={className}>
        <p className="text-sm text-muted-foreground">
          Einlesen … {status.done}/{status.total}
        </p>
        <Progress value={status.total ? (status.done / status.total) * 100 : 0} className="mt-1" />
      </div>
    );
  }
  if (status?.state === 'error') {
    return (
      <Alert variant="destructive" className={className}>
        <AlertDescription>{status.error}</AlertDescription>
      </Alert>
    );
  }
  if (status?.state === 'done' && status.finishedAt) {
    return (
      <p className={`text-sm text-muted-foreground ${className ?? ''}`}>
        Zuletzt eingelesen {formatDateTime(status.finishedAt)}
      </p>
    );
  }
  return null;
}
