import { Play } from 'lucide-react';
import Link from 'next/link';
import { Thumb } from '@/components/Thumb';
import { Card } from '@/components/ui/card';
import { signMediaUrl } from '@/lib/auth/mediaUrl';
import type { VideoItem } from '@/lib/catalog/queries';
import { formatDuration, formatLastSeen } from '@/lib/format';

const linkClass =
  'block rounded-[28px] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';

/** Restzeit und zuletzt gesehen, z. B. „noch 6:28 · Gestern“. */
function remaining(v: VideoItem, now: number) {
  return [
    v.duration !== null && `noch ${formatDuration(v.duration - v.position)}`,
    v.updatedAt !== null && formatLastSeen(v.updatedAt, now),
  ]
    .filter(Boolean)
    .join(' · ');
}

function Bar({ v, className }: { v: VideoItem; className: string }) {
  if (v.duration === null) return null;
  return (
    <div className={`overflow-hidden rounded-full bg-white/40 ${className}`}>
      <div
        className="h-full rounded-full bg-white"
        style={{ width: `${(v.position / v.duration) * 100}%` }}
      />
    </div>
  );
}

/** Erstes Video als Hero, weitere als kompakte Karten; `now` in Unix-Sekunden. */
export function ContinueWatching({ videos, now }: { videos: VideoItem[]; now: number }) {
  if (videos.length === 0) return null;
  const thumb = (v: VideoItem) =>
    v.thumbDone ? signMediaUrl('thumbs', `${v.relPath}.jpg`, now) : null;
  const [hero, ...more] = videos;
  return (
    <section aria-label="Weiterschauen" className="space-y-3">
      <div className="grid grid-cols-1">
        <Link data-slot="hero" href={`/video/${hero.id}`} className={linkClass}>
          <Card className="gap-0 rounded-[28px] p-2.5 transition-shadow hover:shadow-lg sm:flex-row sm:items-stretch sm:gap-5">
            <div className="relative overflow-hidden rounded-[20px] sm:w-[58%] sm:shrink-0">
              <Thumb src={thumb(hero)} className="w-full" />
              <div className="absolute inset-0 bg-linear-to-t from-black/45 via-transparent" />
              <span className="absolute top-1/2 left-1/2 grid size-16 -translate-1/2 place-items-center rounded-full bg-white/80 text-primary shadow-lg backdrop-blur">
                <Play className="size-6 fill-current" />
              </span>
              {hero.duration !== null && (
                <div className="absolute inset-x-4 bottom-3.5 flex items-center gap-3 text-[13px] font-medium text-white">
                  <Bar v={hero} className="h-1.5 flex-1" />
                  {formatDuration(hero.position)} / {formatDuration(hero.duration)}
                </div>
              )}
            </div>
            <div className="flex flex-col px-2.5 pt-3.5 pb-2 sm:flex-1 sm:px-0 sm:py-4 sm:pr-4">
              <p className="text-[13px] font-semibold text-primary">Weiterschauen</p>
              <h3 className="mt-1 text-xl leading-6 font-semibold tracking-tight sm:text-[26px] sm:leading-8">
                {hero.title}
              </h3>
              <p className="mt-1.5 text-[15px] text-muted-foreground">
                {hero.courseTitle} · {hero.chapterTitle}
              </p>
              <p className="mt-1 text-[13px] text-muted-foreground">{remaining(hero, now)}</p>
              <span className="mt-auto inline-flex h-11 w-fit items-center gap-2 rounded-full bg-primary px-4 text-[15px] font-medium text-primary-foreground shadow-[0_8px_20px_-8px_var(--primary)] max-sm:hidden">
                <Play className="size-4 fill-current" />
                Fortsetzen bei {formatDuration(hero.position)}
              </span>
            </div>
          </Card>
        </Link>
      </div>
      {more.length > 0 && (
        <div
          data-slot="continue-more"
          className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0"
        >
          {more.map((v) => (
            <Link
              key={v.id}
              href={`/video/${v.id}`}
              className={`${linkClass} w-[300px] shrink-0 snap-start rounded-[22px] sm:w-auto`}
            >
              <Card className="flex-row items-center gap-3 rounded-[22px] p-2 transition-shadow hover:shadow-lg">
                <div className="relative w-28 shrink-0 overflow-hidden rounded-[14px]">
                  <Thumb src={thumb(v)} className="w-full" />
                  <Bar v={v} className="absolute inset-x-2 bottom-1.5 h-1" />
                </div>
                <div className="min-w-0 pr-2">
                  <h3 className="truncate text-[15px] font-semibold">{v.title}</h3>
                  <p className="truncate text-[13px] text-muted-foreground">{v.courseTitle}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{remaining(v, now)}</p>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
