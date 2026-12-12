/** Ab diesem Anteil der Dauer gilt ein Video als gesehen. */
const WATCHED_RATIO = 0.9;
/** Innerhalb der letzten Sekunden startet ein Video wieder bei 0. */
const RESTART_MARGIN = 5;

export const isWatchedAt = (position: number, duration: number) =>
  position >= WATCHED_RATIO * duration;

export function startPosition(
  { position, watched }: { position: number; watched: boolean },
  duration: number,
): number {
  return watched || position >= duration - RESTART_MARGIN ? 0 : position;
}

type Resumable = { playable: boolean; watched: boolean; position: number };

/** Ziel von „Fortsetzen“: erstes begonnenes, sonst erstes ungesehenes Video; alle gesehen → erstes („von vorn“). */
export function resumeTarget<T extends Resumable>(
  videos: T[],
): { video: T; fromStart: boolean } | null {
  const playable = videos.filter((v) => v.playable);
  const open =
    playable.find((v) => !v.watched && v.position > 0) ?? playable.find((v) => !v.watched);
  if (open) return { video: open, fromStart: false };
  return playable.length ? { video: playable[0], fromStart: true } : null;
}
