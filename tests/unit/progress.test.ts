import { expect, test } from 'vitest';
import { resumeTarget, startPosition } from '../../lib/progress';

const v = (id: string, state: 'neu' | 'begonnen' | 'gesehen', playable = true) => ({
  id,
  playable,
  watched: state === 'gesehen',
  position: state === 'begonnen' ? 12 : 0,
});

test('Fortsetzen: begonnenes Video vor dem ersten neuen', () => {
  expect(resumeTarget([v('a', 'gesehen'), v('b', 'begonnen'), v('c', 'neu')])).toEqual({
    video: expect.objectContaining({ id: 'b' }),
    fromStart: false,
  });
});

test('Fortsetzen: ohne begonnenes das erste neue', () => {
  expect(resumeTarget([v('a', 'gesehen'), v('b', 'neu'), v('c', 'neu')])).toEqual({
    video: expect.objectContaining({ id: 'b' }),
    fromStart: false,
  });
});

test('Fortsetzen: alle gesehen → erstes Video, von vorn', () => {
  expect(resumeTarget([v('a', 'gesehen'), v('b', 'gesehen')])).toEqual({
    video: expect.objectContaining({ id: 'a' }),
    fromStart: true,
  });
});

test('Fortsetzen: nicht abspielbare werden übersprungen, ohne abspielbare kein Ziel', () => {
  expect(resumeTarget([v('a', 'begonnen', false), v('b', 'neu')])?.video.id).toBe('b');
  expect(resumeTarget([v('a', 'gesehen'), v('b', 'neu', false)])).toEqual({
    video: expect.objectContaining({ id: 'a' }),
    fromStart: true,
  });
  expect(resumeTarget([v('a', 'neu', false)])).toBeNull();
});

test('Startposition: gespeicherte Position, außer gesehen oder in den letzten 5 s', () => {
  expect(startPosition({ position: 40, watched: false }, 100)).toBe(40);
  expect(startPosition({ position: 94, watched: false }, 100)).toBe(94);
  expect(startPosition({ position: 95, watched: false }, 100)).toBe(0);
  expect(startPosition({ position: 40, watched: true }, 100)).toBe(0);
});
