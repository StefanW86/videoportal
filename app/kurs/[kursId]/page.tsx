import { Play } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Header } from '@/components/Header';
import { WatchedToggle } from '@/components/WatchedToggle';
import { Thumb } from '@/components/Thumb';
import { ChapterHeading, VideoList, VideoRow } from '@/components/VideoRow';
import { HeaderBreadcrumb } from '@/components/HeaderBreadcrumb';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { thumbUrl } from '@/lib/auth/mediaUrl';
import { getCourse, type VideoItem } from '@/lib/catalog/queries';
import { formatTotalDuration, plural, unixNow } from '@/lib/format';
import { resumeTarget } from '@/lib/progress';

/** Kurzbezeichnung für „Fortsetzen mit …“: „Kapitel.Video“, ohne Nummer der Titel. */
function videoLabel(v: VideoItem) {
  if (v.nr === null) return v.title;
  return v.chapterNr === null ? `${v.nr}` : `${v.chapterNr}.${v.nr}`;
}

export default async function CoursePage({ params }: { params: Promise<{ kursId: string }> }) {
  const { kursId } = await params;
  const course = getCourse(kursId);
  if (!course) notFound();

  const now = unixNow();
  const thumb = (v: VideoItem) => thumbUrl(v, now);
  const videos = course.chapters.flatMap((c) => c.videos);
  const cover = videos.find((v) => v.playable && v.thumbDone);
  const playable = videos.filter((v) => v.playable);
  const watched = playable.filter((v) => v.watched).length;
  const resume = resumeTarget(videos);
  const totalSeconds = playable.reduce((sum, v) => sum + (v.duration ?? 0), 0);

  return (
    <>
      <Header>
        <HeaderBreadcrumb links={[{ href: '/', label: 'Kurse' }]} page={course.title} />
      </Header>
      <Card className="mt-1 gap-0 rounded-[28px] p-2.5 sm:flex-row sm:items-center sm:gap-6">
        <Thumb
          src={cover ? thumb(cover) : null}
          className="w-full shrink-0 rounded-[20px] sm:w-[46%]"
        />
        <div className="px-2 pt-4 pb-2 sm:flex-1 sm:p-0 sm:pr-4">
          <h2 className="text-[26px] leading-8 font-bold tracking-tight sm:text-[34px] sm:leading-[41px]">
            {course.title}
          </h2>
          <p className="mt-1.5 text-[15px] text-muted-foreground">
            {`${course.chapters.length} Kapitel · ${plural(playable.length, 'Video', 'Videos')} · ${formatTotalDuration(totalSeconds)}`}
          </p>
          <div className="mt-4 flex items-center gap-3">
            <Progress
              value={playable.length ? (watched / playable.length) * 100 : 0}
              className="h-1.5 flex-1"
            />
            <span className="text-[13px] font-semibold">
              {watched} von {playable.length}
            </span>
          </div>
          {resume && (
            <Button asChild className="mt-5 h-11 px-5 text-[15px] max-sm:w-full">
              <Link href={`/video/${resume.video.id}`}>
                <Play className="fill-current" />
                {resume.fromStart ? 'Von vorn' : `Fortsetzen mit ${videoLabel(resume.video)}`}
              </Link>
            </Button>
          )}
        </div>
      </Card>
      <div className="pb-10">
        {course.chapters.map((chapter) => (
          <section key={chapter.id} className="mt-7">
            <ChapterHeading
              nr={chapter.nr}
              title={chapter.title}
              aside={`${chapter.videos.filter((v) => v.playable && v.watched).length}/${chapter.videos.filter((v) => v.playable).length} gesehen`}
            />
            <VideoList>
              {chapter.videos.map((v) => (
                <VideoRow
                  key={v.id}
                  video={v}
                  thumbSrc={thumb(v)}
                  action={<WatchedToggle videoId={v.id} watched={v.watched} />}
                />
              ))}
            </VideoList>
          </section>
        ))}
      </div>
    </>
  );
}
