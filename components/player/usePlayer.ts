'use client';

import { useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react';
import { toast } from 'sonner';
import { SAVE_ERROR, saveWatched } from '@/components/progressClient';
import { nextPlayableAfter } from '@/lib/catalog/next';
import { isWatchedAt, startPosition } from '@/lib/progress';
import type { PlayerVideo } from './Player';

// WebKit setzt bei preload="metadata" einen Sprung exakt ans Ende auf 0 zurück.
const END_MARGIN = 0.1;

type Progress = Pick<PlayerVideo, 'position' | 'watched'>;

/** Zustand und Ereignisse des Players an einer Stelle: Quellwechsel, Sprünge, Tempo. */
export function usePlayer({
  videoRef,
  videos: loaded,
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
  // Seit dem Laden der Seite geänderter Fortschritt, damit Outline und Fortsetzen aktuell bleiben.
  const [changes, setChanges] = useState<Record<string, Progress>>({});
  // Videoende erreicht: Overlay mit Countdown bzw. Kursende wird gezeigt.
  const [ended, setEnded] = useState(false);
  const saveFailed = useRef(false);
  const videos = loaded.map((v) => ({ ...v, ...changes[v.id] }));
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
    // Eine Ablehnung (z. B. Autoplay-Sperre) lässt das Video pausiert; der Nutzer startet es selbst.
    if (resumeAfterLoad.current) video.play().catch(() => {});
    resumeAfterLoad.current = null;
  }, [currentId, videoRef]);

  function notifySaveFailed() {
    if (saveFailed.current) return;
    saveFailed.current = true;
    toast.error(SAVE_ERROR);
  }

  /** Aktuelle Position des Elements speichern; ohne bekannte Dauer (nichts geladen) passiert nichts. */
  function save(video: HTMLVideoElement, id: string, beacon = false) {
    const { duration } = video;
    if (!(duration > 0) || !isFinite(duration)) return;
    const position = Math.min(video.currentTime, duration);
    const body = JSON.stringify({ position, duration });
    const url = `/api/progress/${id}`;
    if (beacon) {
      navigator.sendBeacon(url, new Blob([body], { type: 'application/json' }));
      return;
    }
    setChanges((c) => ({
      ...c,
      [id]: {
        position,
        watched:
          (c[id] ?? videos.find((v) => v.id === id)!).watched || isWatchedAt(position, duration),
      },
    }));
    void fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
      keepalive: true,
    }).then((r) => r.ok || notifySaveFailed(), notifySaveFailed);
  }
  const saveCurrent = () => videoRef.current && save(videoRef.current, currentId);

  // Fortschritt alle 5 s während der Wiedergabe, beim Verlassen der Seite bzw. des Players.
  const saveWhilePlaying = useEffectEvent((video: HTMLVideoElement) => {
    if (!video.paused) save(video, currentId);
  });
  const saveOnLeave = useEffectEvent((video: HTMLVideoElement, id: string) =>
    save(video, id, true),
  );
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    // Beim Videowechsel läuft der Cleanup erst, wenn `currentId` schon die neue ID ist.
    const id = currentId;
    const timer = setInterval(() => saveWhilePlaying(video), 5000);
    const leave = () => saveOnLeave(video, id);
    window.addEventListener('pagehide', leave);
    return () => {
      clearInterval(timer);
      window.removeEventListener('pagehide', leave);
      leave();
    };
  }, [currentId, videoRef]);

  function resume() {
    const video = videoRef.current;
    if (video && video.duration > 0) {
      const at = startPosition(current, video.duration);
      if (at > 0) video.currentTime = at;
    }
  }
  const resumeOnMount = useEffectEvent(() => {
    if (videoRef.current?.readyState) resume();
  });
  // Die Metadaten können vor der Hydration geladen sein; dann kommt kein `loadedmetadata` mehr.
  useEffect(() => resumeOnMount(), []);

  /** `play`: auch starten, wenn das Element pausiert ist (am Videoende). */
  function select(id: string, play = false) {
    if (id === currentId) return;
    saveCurrent();
    resumeAfterLoad.current = play || (!!videoRef.current && !videoRef.current.paused);
    setEnded(false);
    setCurrentId(id);
    window.history.replaceState(null, '', `/video/${id}`);
  }

  function skip(seconds: number) {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.max(
      0,
      Math.min(video.currentTime + seconds, (video.duration || Infinity) - END_MARGIN),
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

  async function changeWatched(watched: boolean) {
    // Sonst speichert das Element später seine alte Position und macht „ungesehen“ rückgängig.
    // `load()` statt Sprung auf 0: WebKit spielt nach einem Sprung vom Videoende teils selbst los.
    if (!watched) videoRef.current?.load();
    setChanges((c) => ({
      ...c,
      [currentId]: { watched, position: watched ? current.position : 0 },
    }));
    if (!(await saveWatched(currentId, watched))) notifySaveFailed();
  }

  return {
    current,
    videos,
    rate,
    hasNext: !!next,
    select,
    saveCurrent,
    skip,
    selectNext: () => next && select(next.id),
    next,
    ended,
    playNext: () => next && select(next.id, true),
    cancelEnded: () => setEnded(false),
    changeRate,
    changeWatched,
    videoProps: {
      onLoadedMetadata: () => {
        applyRate();
        resume();
      },
      onEnded: () => setEnded(true),
      onPlay: () => setEnded(false),
      onSeeking: () => setEnded(false),
      onPause: saveCurrent,
      onSeeked: saveCurrent,
    },
  };
}
