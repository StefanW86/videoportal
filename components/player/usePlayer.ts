'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { toast } from 'sonner';
import { nextPlayableAfter } from '@/lib/catalog/next';
import type { PlayerVideo } from './Player';

/** Zustand und Ereignisse des Players an einer Stelle: Quellwechsel, Sprünge, Tempo. */
export function usePlayer({
  videoRef,
  videos,
  initialId,
  initialRate,
}: {
  videoRef: RefObject<HTMLVideoElement | null>;
  videos: PlayerVideo[];
  initialId: string;
  initialRate: number;
}) {
  const resumeAfterLoad = useRef<boolean | null>(null);
  const [currentId, setCurrentId] = useState(initialId);
  const [rate, setRate] = useState(initialRate);
  const current = videos.find((v) => v.id === currentId)!;
  const next = nextPlayableAfter(videos, currentId);

  const applyRate = () => {
    const video = videoRef.current;
    if (video) video.playbackRate = video.defaultPlaybackRate = rate;
  };
  useEffect(applyRate);

  // Nach dem Rendern der neuen `src`: neu laden, bei vorheriger Wiedergabe weiterspielen.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || resumeAfterLoad.current === null) return;
    video.load();
    if (resumeAfterLoad.current) void video.play();
    resumeAfterLoad.current = null;
  }, [currentId, videoRef]);

  function select(id: string) {
    if (id === currentId) return;
    resumeAfterLoad.current = !!videoRef.current && !videoRef.current.paused;
    setCurrentId(id);
    window.history.replaceState(null, '', `/video/${id}`);
  }

  function skip(seconds: number) {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.max(
      0,
      Math.min(video.currentTime + seconds, video.duration || Infinity),
    );
  }

  async function changeRate(value: number) {
    setRate(value);
    const saved = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ playbackRate: value }),
    }).then(
      (r) => r.ok,
      () => false,
    );
    if (!saved) toast.error('Tempo konnte nicht gespeichert werden');
  }

  return {
    current,
    rate,
    hasNext: !!next,
    select,
    skip,
    selectNext: () => next && select(next.id),
    changeRate,
    videoProps: { onLoadedMetadata: applyRate },
  };
}
