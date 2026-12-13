import './catalogEnv';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { CourseGrid } from '../../components/CourseGrid';
import { VideoRow } from '../../components/VideoRow';
import { syncCatalog } from '../../lib/catalog/sync';
import { listCourses } from '../../lib/catalog/queries';
import { openDb } from '../../lib/db';
import { makeTmp, mirror, removeDir } from './catalogEnv';

const render = (courses: ReturnType<typeof listCourses>) =>
  renderToStaticMarkup(createElement(CourseGrid, { courses, now: 1_700_000_000 }));

test('Startseite: leerer Katalog zeigt „Noch keine Kurse“ und /kurse', () => {
  const html = render([]);

  expect(html).toContain('Noch keine Kurse');
  expect(html).toContain('/kurse');
  expect(html).toMatch(/<button[^>]*>.*Neu einlesen<\/button>/);
});

test('Startseite: Kennzeichen „Neu“ und „Abgeschlossen“, Ring mit Prozent, Summenzeile', () => {
  const course = { nr: 1, coverRelPath: null };
  const html = render([
    { ...course, id: 'a', title: 'Offen', total: 4, watched: 0, started: false },
    { ...course, id: 'b', title: 'Begonnen', total: 4, watched: 1, started: true },
    { ...course, id: 'c', title: 'Fertig', total: 2, watched: 2, started: true },
  ]);
  const card = (title: string) => html.split('href="/kurs/').find((s) => s.includes(title))!;

  expect(card('Offen')).toContain('>Neu<');
  expect(card('Begonnen')).not.toMatch(/>Neu<|Abgeschlossen/);
  expect(card('Begonnen')).toMatch(/role="progressbar"[^>]*aria-valuenow="25"/);
  expect(card('Fertig')).toContain('Abgeschlossen');
  expect(card('Fertig')).toMatch(/aria-valuenow="100"/);
  expect(html).toContain('3 Kurse · 10 Videos');
});

test('Startseite: mit Katalog keine Leer-Meldung, Karte mit Titel und Fortschritt', async () => {
  const tmp = makeTmp();
  const kurse = path.join(tmp, 'kurse');
  mkdirSync(kurse);
  mirror(kurse, '01 Grundlagen');
  const db = openDb(path.join(tmp, 'videoportal.db'));
  try {
    await syncCatalog(db, kurse);
    const html = render(listCourses(db));

    expect(html).not.toContain('Noch keine Kurse');
    expect(html).toContain('Grundlagen');
    expect(html).toContain('0 von 5 gesehen');
  } finally {
    db.close();
    removeDir(tmp);
  }
});

test('Kurskarte: 199 von 200 ist nicht abgeschlossen, Ring unter 100 %', () => {
  const html = render([
    { id: 'a', nr: 1, title: 'Fast', total: 200, watched: 199, started: true, coverRelPath: null },
  ]);
  expect(html).toContain('aria-valuenow="99"');
  expect(html).not.toContain('Abgeschlossen');
});

test('Videozeile: Dauer 0 zeigt weder Positionsbalken noch Restzeit', () => {
  const video = {
    id: 'v',
    relPath: 'k/c/01 V.mp4',
    nr: 1,
    title: 'V',
    duration: 0,
    playable: true,
    reason: null,
    needsRemux: false,
    remuxDone: false,
    thumbDone: false,
    mime: 'video/mp4',
    position: 5,
    watched: false,
    updatedAt: 1,
    courseId: 'k',
    courseTitle: 'K',
    chapterId: 'c',
    chapterNr: 1,
    chapterTitle: 'C',
  };
  const html = renderToStaticMarkup(createElement(VideoRow, { video, thumbSrc: null }));
  expect(html).not.toContain('role="progressbar"');
  expect(html).not.toContain('noch');
});
