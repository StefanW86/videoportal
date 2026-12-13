'use client';

import { useRef } from 'react';
import { Header } from '@/components/Header';
import { AutoplayOverlay } from './AutoplayOverlay';
import { CourseOutline } from './CourseOutline';
import { PlayerBar } from './PlayerBar';
import { usePlayer } from './usePlayer';
import { VideoBreadcrumb } from './VideoBreadcrumb';
import type { VideoItem } from '@/lib/catalog/queries';

export type PlayerVideo = VideoItem & { src: string | null; thumbSrc: string | null };

export function Player(props: { videos: PlayerVideo[]; initialId: string; initialRate: number }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const player = usePlayer({ videoRef, ...props });
  const { current } = player;
  return (
    <>
      <Header>
        <VideoBreadcrumb
          courseId={current.courseId}
          courseTitle={current.courseTitle}
          title={current.title}
          onLeave={player.saveCurrent}
        />
      </Header>
      <div className="grid gap-4 pb-6 min-[900px]:grid-cols-[2fr_1fr]">
        <div className="min-w-0 space-y-3">
          <div>
            <h2 className="text-xl font-semibold">{current.title}</h2>
            <p className="text-sm text-muted-foreground">{current.chapterTitle}</p>
          </div>
          <div className="relative">
            <video
              ref={videoRef}
              controls
              playsInline
              preload="metadata"
              {...{ 'x-webkit-airplay': 'allow' }}
              src={current.src ?? undefined}
              className="aspect-video w-full rounded-lg bg-black"
              {...player.videoProps}
            />
            {player.ended && (
              <AutoplayOverlay
                next={player.next}
                courseId={current.courseId}
                onPlay={player.playNext}
                onCancel={player.cancelEnded}
              />
            )}
          </div>
          <PlayerBar
            rate={player.rate}
            watched={current.watched}
            hasNext={player.hasNext}
            onSkip={player.skip}
            onRate={player.changeRate}
            onWatched={player.changeWatched}
            onNext={player.selectNext}
          />
        </div>
        <div className="relative min-h-0">
          <div className="min-[900px]:absolute min-[900px]:inset-0 min-[900px]:overflow-y-auto">
            <CourseOutline videos={player.videos} currentId={current.id} onSelect={player.select} />
          </div>
        </div>
      </div>
    </>
  );
}
