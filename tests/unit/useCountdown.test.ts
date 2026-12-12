import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { startCountdown } from '../../components/player/useCountdown';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

test('Countdown 5 s: Anzeige 5,4,3,2,1, onDone genau einmal nach 5000 ms', () => {
  const shown: number[] = [];
  const onDone = vi.fn();
  startCountdown(5, (n) => shown.push(n), onDone);
  vi.advanceTimersByTime(4999);
  expect(shown).toEqual([5, 4, 3, 2, 1]);
  expect(onDone).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(onDone).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(10_000);
  expect(onDone).toHaveBeenCalledTimes(1);
});

test('cancel() bei 3000 ms: kein onDone', () => {
  const onDone = vi.fn();
  const cancel = startCountdown(5, () => {}, onDone);
  vi.advanceTimersByTime(3000);
  cancel();
  vi.advanceTimersByTime(10_000);
  expect(onDone).not.toHaveBeenCalled();
});
