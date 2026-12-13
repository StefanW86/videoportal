import Link from 'next/link';
import { courseGridClass } from '@/components/CourseGrid';
import { Thumb } from '@/components/Thumb';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { signMediaUrl } from '@/lib/auth/mediaUrl';
import type { VideoItem } from '@/lib/catalog/queries';
import { formatDuration } from '@/lib/format';

/** `now` in Unix-Sekunden für die Signatur der Vorschaubilder. */
export function ContinueWatching({ videos, now }: { videos: VideoItem[]; now: number }) {
  if (videos.length === 0) return null;
  return (
    <section aria-labelledby="continue-watching" className="pb-6">
      <h2 id="continue-watching" className="mb-3 text-lg font-semibold">
        Weiterschauen
      </h2>
      <div className={courseGridClass}>
        {videos.map((v) => (
          <Link
            key={v.id}
            href={`/video/${v.id}`}
            className="block rounded-xl focus-visible:ring-[3px] focus-visible:ring-ring/50 outline-none"
          >
            <Card className="gap-0 overflow-hidden py-0 transition-shadow hover:shadow-md">
              <Thumb
                src={v.thumbDone ? signMediaUrl('thumbs', `${v.relPath}.jpg`, now) : null}
                className="w-full"
              />
              <CardContent className="space-y-1 p-4">
                <p className="text-sm text-muted-foreground">{v.courseTitle}</p>
                <h3 className="font-semibold">{v.title}</h3>
                {v.duration !== null && (
                  <>
                    <Progress value={(v.position / v.duration) * 100} />
                    <p className="text-sm text-muted-foreground">
                      noch {formatDuration(v.duration - v.position)}
                    </p>
                  </>
                )}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </section>
  );
}
