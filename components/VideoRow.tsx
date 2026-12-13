import { Ban, Play } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Thumb } from '@/components/Thumb';
import { ThumbProgress } from '@/components/ThumbProgress';
import { WatchedCircle } from '@/components/WatchedCircle';
import { Badge } from '@/components/ui/badge';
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
  const left =
    video.position > 0 && !video.watched && video.duration
      ? Math.max(0, video.duration - video.position)
      : null;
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
        {left !== null && (
          <ThumbProgress
            position={video.position}
            duration={video.position + left}
            className="absolute inset-x-1.5 bottom-1 h-1"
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
          {left !== null && (
            <span className="font-medium text-primary">· noch {formatDuration(left)}</span>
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

/** Kapitelkopf über einer `VideoList` mit Angabe rechts (Zähler bzw. Position). */
export function ChapterHeading({
  nr,
  title,
  aside,
}: {
  nr: number | null;
  title: string;
  aside: ReactNode;
}) {
  return (
    <h3 className="mb-2 flex items-baseline justify-between gap-3 px-1 text-[17px] font-semibold">
      <span className="min-w-0">
        {nr !== null && `${nr} `}
        {title}
      </span>
      <span className="shrink-0 text-[13px] font-normal text-muted-foreground">{aside}</span>
    </h3>
  );
}
