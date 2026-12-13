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
      <div className="grid gap-6 pt-1 pb-10 min-[900px]:grid-cols-[2fr_1fr]">
        <div className="min-w-0 space-y-4">
          <div className="relative overflow-hidden rounded-[18px] shadow-[0_24px_60px_-24px_rgb(20_30_60/0.6)] sm:rounded-[24px]">
            <video
              ref={videoRef}
              controls
              playsInline
              preload="metadata"
              {...{ 'x-webkit-airplay': 'allow' }}
              src={current.src ?? undefined}
              className="block aspect-video w-full bg-black"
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
          <div>
            <p className="text-[13px] font-semibold text-primary">
              {`${current.courseTitle} · ${current.chapterNr !== null ? `Kapitel ${current.chapterNr}` : current.chapterTitle}`}
            </p>
            <h2 className="mt-0.5 text-[22px] leading-7 font-bold tracking-tight sm:text-[28px] sm:leading-9">
              {current.title}
            </h2>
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
