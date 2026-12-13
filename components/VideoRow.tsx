import { Ban, Play } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Thumb } from '@/components/Thumb';
import { WatchedCircle } from '@/components/WatchedCircle';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import type { VideoItem } from '@/lib/catalog/queries';
import { formatDuration } from '@/lib/format';
import { cn } from '@/lib/utils';

const rowClass = 'flex items-center gap-3 px-3 py-2.5';
const pill = 'rounded-full border-0 px-2 py-0.5 text-xs font-medium';

type VideoRowProps = {
  video: VideoItem;
  thumbSrc: string | null;
  /** Kleineres Vorschaubild, für den Kursinhalt neben dem Player. */
  compact?: boolean;
  current?: boolean;
  /** Bedienelement neben dem Link (nur bei abspielbaren Videos); sonst Kreis „gesehen“. */
  action?: ReactNode;
  /** Ersetzt die Navigation durch den Link. */
  onSelect?: () => void;
};

/** Zeile einer gruppierten Glasliste (`VideoList`). */
export function VideoRow({ video, thumbSrc, compact, current, action, onSelect }: VideoRowProps) {
  const begun = video.position > 0 && !video.watched && video.duration !== null;
  const content = (
    <>
      <div
        className={cn(
          'relative shrink-0 overflow-hidden rounded-[10px]',
          compact ? 'w-[76px]' : 'w-[104px]',
          !video.playable && 'grayscale',
        )}
      >
        <Thumb src={thumbSrc} className="w-full" />
        {current && (
          <span className="absolute inset-0 grid place-items-center bg-black/20 text-white">
            <Play className="size-4 fill-current" />
          </span>
        )}
        {begun && (
          <Progress
            value={(video.position / video.duration!) * 100}
            className="absolute inset-x-1.5 bottom-1 h-1 w-auto bg-white/40 *:data-[slot=progress-indicator]:bg-white"
          />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            'text-[15px] leading-5 font-medium',
            compact ? 'line-clamp-2' : 'truncate',
            current && 'text-primary',
          )}
        >
          {video.nr !== null && (
            <span className="mr-1.5 font-normal text-muted-foreground">{video.nr}</span>
          )}
          {video.title}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
          {video.playable ? (
            video.duration !== null && <span>{formatDuration(video.duration)}</span>
          ) : (
            <>
              <Badge className={`${pill} bg-[#ffe9e7] text-destructive`}>
                <Ban /> Nicht abspielbar
              </Badge>
              <span className="max-sm:hidden">{video.reason}</span>
            </>
          )}
          {begun && (
            <span className="font-medium text-primary">
              · noch {formatDuration(video.duration! - video.position)}
            </span>
          )}
          {video.nr === null && (
            <Badge className={`${pill} bg-black/5 text-muted-foreground`}>ohne Nummer</Badge>
          )}
        </div>
      </div>
    </>
  );
  if (!video.playable) {
    return (
      <div data-slot="video-row" className={cn(rowClass, 'opacity-70')}>
        {content}
      </div>
    );
  }
  return (
    <div
      data-slot="video-item"
      className={cn('flex items-center pr-1.5', current && 'bg-accent/80')}
    >
      <Link
        data-slot="video-row"
        href={`/video/${video.id}`}
        aria-current={current || undefined}
        onClick={
          onSelect &&
          ((e) => {
            e.preventDefault();
            onSelect();
          })
        }
        className={cn(rowClass, 'min-w-0 flex-1 pr-1.5 transition-colors hover:bg-black/[0.03]')}
      >
        {content}
      </Link>
      {action ?? (
        <span className="grid size-11 shrink-0 place-items-center">
          <WatchedCircle watched={video.watched} />
        </span>
      )}
    </div>
  );
}

/** Gruppierte Glasliste mit Trennlinien. */
export function VideoList({ children }: { children: ReactNode }) {
  return (
    <div className="glass divide-y divide-border overflow-hidden rounded-[16px]">{children}</div>
  );
}
