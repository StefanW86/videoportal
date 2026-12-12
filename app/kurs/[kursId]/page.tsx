import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { Header } from '@/components/Header';
import { Thumb } from '@/components/Thumb';
import { VideoRow } from '@/components/VideoRow';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { signMediaUrl } from '@/lib/auth/mediaUrl';
import { getCourse, type VideoItem } from '@/lib/catalog/queries';
import { unixNow } from '@/lib/format';

async function Course({ params }: { params: Promise<{ kursId: string }> }) {
  const { kursId } = await params;
  await connection();
  const course = getCourse(kursId);
  if (!course) notFound();

  const now = unixNow();
  const thumb = (v: VideoItem) =>
    v.playable && v.thumbDone ? signMediaUrl('thumbs', `${v.relPath}.jpg`, now) : null;
  const videos = course.chapters.flatMap((c) => c.videos);
  const cover = videos.find((v) => v.playable && v.thumbDone);
  const watched = videos.filter((v) => v.watched).length;

  return (
    <>
      <Breadcrumb className="mb-4">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/" className="inline-flex min-h-11 items-center">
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
            {watched} von {videos.length} gesehen
          </p>
          <Progress value={videos.length ? (watched / videos.length) * 100 : 0} />
        </div>
      </div>
      <div className="space-y-6 pb-6">
        {course.chapters.map((chapter) => (
          <section key={chapter.id}>
            <h3 className="mb-2 font-semibold">
              {chapter.nr !== null && `${chapter.nr} `}
              {chapter.title} · {chapter.videos.filter((v) => v.watched).length}/
              {chapter.videos.length}
            </h3>
            <div className="space-y-1">
              {chapter.videos.map((v) => (
                <VideoRow key={v.id} video={v} thumbSrc={thumb(v)} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}

export default function CoursePage({ params }: { params: Promise<{ kursId: string }> }) {
  return (
    <>
      <Header />
      <Suspense fallback={<Skeleton className="h-48 w-full" />}>
        <Course params={params} />
      </Suspense>
    </>
  );
}
