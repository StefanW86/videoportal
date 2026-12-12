import './catalogEnv';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { CourseGrid } from '../../components/CourseGrid';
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
    expect(html).toContain('0 von 6 gesehen');
  } finally {
    db.close();
    removeDir(tmp);
  }
});
