import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { Header } from '@/components/Header';
import { Player, type PlayerVideo } from '@/components/player/Player';
import { VideoBreadcrumb } from '@/components/player/VideoBreadcrumb';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { signMediaUrl } from '@/lib/auth/mediaUrl';
import { courseVideos, getVideo } from '@/lib/catalog/queries';
import { unixNow } from '@/lib/format';
import { getPlaybackRate } from '@/lib/settings';

async function VideoPage({ params }: { params: Promise<{ videoId: string }> }) {
  const { videoId } = await params;
  await connection();
  const video = getVideo(videoId);
  if (!video) notFound();
  if (!video.playable) {
    return (
      <>
        <VideoBreadcrumb
          courseId={video.courseId}
          courseTitle={video.courseTitle}
          title={video.title}
        />
        <Alert variant="destructive">
          <AlertTitle>Nicht abspielbar</AlertTitle>
          <AlertDescription>{video.reason}</AlertDescription>
        </Alert>
      </>
    );
  }

  const now = unixNow();
  const videos: PlayerVideo[] = courseVideos(video.courseId).map((v) => ({
    ...v,
    src: v.playable ? signMediaUrl('media', v.relPath, now) : null,
    thumbSrc: v.playable && v.thumbDone ? signMediaUrl('thumbs', `${v.relPath}.jpg`, now) : null,
  }));
  return <Player videos={videos} initialId={videoId} initialRate={getPlaybackRate()} />;
}

export default function Page({ params }: { params: Promise<{ videoId: string }> }) {
  return (
    <>
      <Header />
      <Suspense fallback={<Skeleton className="h-48 w-full" />}>
        <VideoPage params={params} />
      </Suspense>
    </>
  );
}
