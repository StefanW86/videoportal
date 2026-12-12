import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Header } from '@/components/Header';
import { WatchedToggle } from '@/components/WatchedToggle';
import { Thumb } from '@/components/Thumb';
import { VideoRow } from '@/components/VideoRow';
import { breadcrumbLinkClass } from '@/components/breadcrumbLink';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { signMediaUrl } from '@/lib/auth/mediaUrl';
import { getCourse, type VideoItem } from '@/lib/catalog/queries';
import { unixNow } from '@/lib/format';
import { resumeTarget } from '@/lib/progress';

export default async function CoursePage({ params }: { params: Promise<{ kursId: string }> }) {
  const { kursId } = await params;
  const course = getCourse(kursId);
  if (!course) notFound();

  const now = unixNow();
  const thumb = (v: VideoItem) =>
    v.playable && v.thumbDone ? signMediaUrl('thumbs', `${v.relPath}.jpg`, now) : null;
  const videos = course.chapters.flatMap((c) => c.videos);
  const cover = videos.find((v) => v.playable && v.thumbDone);
  const playable = videos.filter((v) => v.playable);
  const watched = playable.filter((v) => v.watched).length;
  const resume = resumeTarget(videos);

  return (
    <>
      <Header />
      <Breadcrumb className="mb-4">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/" className={breadcrumbLinkClass}>
                Kurse
              </Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{course.title}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <div className="mb-6 flex items-center gap-4">
        <Thumb src={cover ? thumb(cover) : null} className="w-24 shrink-0 rounded-md sm:w-40" />
        <div className="min-w-0 flex-1 space-y-2">
          <h2 className="text-xl font-semibold">{course.title}</h2>
          <p className="text-sm text-muted-foreground">
            {watched} von {playable.length} gesehen
          </p>
          <Progress value={playable.length ? (watched / playable.length) * 100 : 0} />
          {resume && (
            <Button asChild className="h-11 bg-blue-600 text-white hover:bg-blue-700">
              <Link href={`/video/${resume.video.id}`}>
                {resume.fromStart ? 'Von vorn' : 'Fortsetzen'}
              </Link>
            </Button>
          )}
        </div>
      </div>
      <div className="space-y-6 pb-6">
        {course.chapters.map((chapter) => (
          <section key={chapter.id}>
            <h3 className="mb-2 font-semibold">
              {chapter.nr !== null && `${chapter.nr} `}
              {chapter.title} · {chapter.videos.filter((v) => v.playable && v.watched).length}/
              {chapter.videos.filter((v) => v.playable).length}
            </h3>
            <div className="space-y-1">
              {chapter.videos.map((v) => (
                <VideoRow
                  key={v.id}
                  video={v}
                  thumbSrc={thumb(v)}
                  action={<WatchedToggle videoId={v.id} watched={v.watched} />}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
