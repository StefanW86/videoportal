import { Check, Ban } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Thumb } from '@/components/Thumb';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import type { VideoItem } from '@/lib/catalog/queries';
import { formatDuration } from '@/lib/format';
import { cn } from '@/lib/utils';

const rowClass = 'flex items-center gap-3 rounded-lg p-2';

function Status({ video }: { video: VideoItem }) {
  if (video.watched) return <Check aria-label="gesehen" className="size-4 text-blue-600" />;
  if (video.position > 0 && video.duration) {
    return (
      <span className="flex items-center gap-2 text-xs text-muted-foreground">
        <Progress value={(video.position / video.duration) * 100} className="w-16" />
        {formatDuration(video.position)} / {formatDuration(video.duration)}
      </span>
    );
  }
  return null;
}

type VideoRowProps = {
  video: VideoItem;
  thumbSrc: string | null;
  /** Kleineres Vorschaubild, für den Kursinhalt neben dem Player. */
  compact?: boolean;
  current?: boolean;
  /** Bedienelement neben dem Link (nur bei abspielbaren Videos). */
  action?: ReactNode;
  /** Ersetzt die Navigation durch den Link. */
  onSelect?: () => void;
};

export function VideoRow({ video, thumbSrc, compact, current, action, onSelect }: VideoRowProps) {
  const content = (
    <>
      <Thumb
        src={thumbSrc}
        className={cn('shrink-0 rounded-md', compact ? 'w-16' : 'w-24 sm:w-[120px]')}
      />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-medium">
          {video.nr !== null && <span className="mr-2 text-muted-foreground">{video.nr}</span>}
          {video.title}
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          {video.duration !== null && <span>{formatDuration(video.duration)}</span>}
          <Status video={video} />
          {video.nr === null && <Badge variant="secondary">ohne Nummer</Badge>}
          {!video.playable && (
            <>
              <Badge variant="outline">
                <Ban /> nicht abspielbar
              </Badge>
              <span>{video.reason}</span>
            </>
          )}
        </div>
      </div>
    </>
  );
  return video.playable ? (
    <div data-slot="video-item" className="flex items-center gap-1">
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
        className={cn(
          rowClass,
          'min-w-0 flex-1 transition-colors hover:bg-accent',
          current && 'bg-accent',
        )}
      >
        {content}
      </Link>
      {action}
    </div>
  ) : (
    <div data-slot="video-row" className={cn(rowClass, 'opacity-50')}>
      {content}
    </div>
  );
}
