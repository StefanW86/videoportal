import { useEffect, useEffectEvent, useState } from 'react';

/** Zählt von `seconds` bis 1 sekündlich herunter (onTick), danach genau einmal onDone. Gibt cancel zurück. */
export function startCountdown(
  seconds: number,
  onTick: (remaining: number) => void,
  onDone: () => void,
) {
  let remaining = seconds;
  onTick(remaining);
  const timer = setInterval(() => {
    remaining -= 1;
    if (remaining > 0) return onTick(remaining);
    clearInterval(timer);
    onDone();
  }, 1000);
  return () => clearInterval(timer);
}

/** Verbleibende Sekunden; der Countdown endet mit dem Unmount der nutzenden Komponente. */
export function useCountdown(seconds: number, onDone: () => void) {
  const [remaining, setRemaining] = useState(seconds);
  const done = useEffectEvent(onDone);
  useEffect(() => startCountdown(seconds, setRemaining, done), [seconds]);
  return remaining;
}
