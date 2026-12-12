import { expect, test } from 'vitest';
import { byName, parseName } from '../../lib/catalog/parseName';

test.each([
  ['01 Grundlagen', { nr: 1, title: 'Grundlagen' }],
  ['2-Intro.mp4', { nr: 2, title: 'Intro' }],
  ['003_ _Teil.mov', { nr: 3, title: 'Teil' }],
  ['Bonus.mp4', { nr: null, title: 'Bonus' }],
  ['2024 Rückblick', { nr: null, title: '2024 Rückblick' }],
  ['Kurs v1.2', { nr: null, title: 'Kurs v1.2' }],
])('parseName(%j)', (name, expected) => {
  expect(parseName(name)).toEqual(expected);
});

test('Sortierung: erst Nummer aufsteigend, dann ohne Nummer alphabetisch', () => {
  expect(['10 B', '2 A', 'Zusatz', 'Anhang'].sort(byName)).toEqual([
    '2 A',
    '10 B',
    'Anhang',
    'Zusatz',
  ]);
});
