import './catalogEnv';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { POST } from '../../app/api/progress/[videoId]/route';
import { PUT } from '../../app/api/watched/[videoId]/route';
import { syncCatalog } from '../../lib/catalog/sync';
import { createSessionToken, SESSION_COOKIE } from '../../lib/auth/session';
import { getDb } from '../../lib/db';
import { makeTmp, mirror, removeDir } from './catalogEnv';

const TEIL_1 = '02 Fortschritt/01 Kapitel/01 Teil 1.mp4';
const AC3 = '01 Grundlagen/02 Vertiefung/03 Ton AC3.mp4';
let tmp: string;

const idOf = (rel: string) =>
  (getDb().prepare('SELECT id FROM video WHERE rel_path = ?').get(rel) as { id: string }).id;
const state = (rel: string) =>
  getDb().prepare('SELECT position, watched FROM progress WHERE rel_path = ?').get(rel);
const request = (method: string, body: string, loggedIn: boolean) =>
  new Request('http://localhost/api', {
    method,
    body,
    headers: loggedIn ? { cookie: `${SESSION_COOKIE}=${createSessionToken(Date.now())}` } : {},
  });
const post = (id: string, body: unknown, loggedIn = true) =>
  POST(request('POST', typeof body === 'string' ? body : JSON.stringify(body), loggedIn), {
    params: Promise.resolve({ videoId: id }),
  });
const put = (id: string, body: unknown, loggedIn = true) =>
  PUT(request('PUT', JSON.stringify(body), loggedIn), { params: Promise.resolve({ videoId: id }) });

beforeEach(async () => {
  vi.stubEnv('SESSION_SECRET', 'geheimnis');
  tmp = makeTmp();
  const kurse = path.join(tmp, 'kurse');
  mkdirSync(kurse);
  mirror(kurse, '01 Grundlagen');
  mirror(kurse, '02 Fortschritt');
  await syncCatalog(getDb(), kurse);
});
afterEach(() => {
  vi.unstubAllEnvs();
  getDb().exec('DELETE FROM course; DELETE FROM progress');
  removeDir(tmp);
});

test('Position speichern; ab 90 % gesehen, bleibt es auch bei kleinerer Position', async () => {
  const id = idOf(TEIL_1);

  expect((await post(id, { position: 4, duration: 8 })).status).toBe(204);
  expect(state(TEIL_1)).toEqual({ position: 4, watched: 0 });

  await post(id, { position: 7.3, duration: 8 });
  expect(state(TEIL_1)).toEqual({ position: 7.3, watched: 1 });

  await post(id, { position: 1, duration: 8 });
  expect(state(TEIL_1)).toEqual({ position: 1, watched: 1 });
});

test('ohne Session → 401 und nichts gespeichert', async () => {
  const id = idOf(TEIL_1);

  expect((await post(id, { position: 4, duration: 8 }, false)).status).toBe(401);
  expect((await put(id, { watched: true }, false)).status).toBe(401);
  expect(state(TEIL_1)).toBeUndefined();
});

test.each([
  { position: -1, duration: 8 },
  { position: 9.5, duration: 8 },
  { position: 1, duration: 0 },
  'abc',
])('ungültiger Body %j → 400', async (body) => {
  expect((await post(idOf(TEIL_1), body)).status).toBe(400);
  expect(state(TEIL_1)).toBeUndefined();
});

test('unbekannte ID und nicht abspielbares Video → 404', async () => {
  const body = { position: 1, duration: 8 };

  expect((await post('unbekannt', body)).status).toBe(404);
  expect((await put('unbekannt', { watched: true })).status).toBe(404);
  expect((await post(idOf(AC3), body)).status).toBe(404);
  expect((await put(idOf(AC3), { watched: true })).status).toBe(404);
  expect(state(AC3)).toBeUndefined();
  expect(state(AC3)).toBeUndefined();
});

test('PUT watched: true markiert, false setzt gesehen und Position zurück', async () => {
  const id = idOf(TEIL_1);
  await post(id, { position: 4, duration: 8 });

  expect((await put(id, { watched: true })).status).toBe(204);
  expect(state(TEIL_1)).toEqual({ position: 4, watched: 1 });

  expect((await put(id, { watched: false })).status).toBe(204);
  expect(state(TEIL_1)).toEqual({ position: 0, watched: 0 });
});

test('PUT watched mit ungültigem Wert → 400', async () => {
  expect((await put(idOf(TEIL_1), { watched: 'ja' })).status).toBe(400);
  expect(state(TEIL_1)).toBeUndefined();
});
