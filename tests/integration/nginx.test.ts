import { readFileSync } from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { signMediaUrl } from '../../lib/auth/mediaUrl';

const BASE = process.env.E2E_BASE_URL;
const SECRET = process.env.E2E_MEDIA_SECRET;
const KURSE = path.join(import.meta.dirname, '..', 'fixtures', 'kurse');

const LANG = '01 Grundlagen/02 Vertiefung/01 Lang.mp4';
const OHNE_FASTSTART = '01 Grundlagen/02 Vertiefung/02 Ohne Faststart.mp4';
const now = () => Math.floor(Date.now() / 1000);
const media = (rel: string) => signMediaUrl('media', rel, now());
const get = (url: string, headers: Record<string, string> = {}) =>
  fetch(BASE + url, { headers, redirect: 'manual' });
const query = (url: string) => url.slice(url.indexOf('?'));

/** Namen der obersten Atome einer MP4-Datei. */
function topLevelAtoms(buf: Buffer): string[] {
  const names: string[] = [];
  for (let pos = 0; pos + 8 <= buf.length;) {
    names.push(buf.toString('latin1', pos + 4, pos + 8));
    pos += buf.readUInt32BE(pos);
  }
  return names;
}

describe.skipIf(!BASE || !SECRET)('nginx-Auslieferung', { timeout: 90_000 }, () => {
  beforeAll(() => {
    process.env.MEDIA_SECRET = SECRET;
  });

  describe('Signatur', () => {
    it('ohne s und e: 403', async () => {
      const url = media(LANG);
      expect((await get(url.slice(0, url.indexOf('?')))).status).toBe(403);
    });

    it('falsches s: 403', async () => {
      const url = media(LANG).replace(/s=.*/, 's=falsch');
      expect((await get(url)).status).toBe(403);
    });

    it('abgelaufenes e, korrekt signiert: 410', async () => {
      const abgelaufen = signMediaUrl('media', LANG, now() - 2 * 24 * 60 * 60);
      expect((await get(abgelaufen)).status).toBe(410);
    });

    it('Signatur von Datei A auf Pfad B: 403', async () => {
      const fremd = media('01 Grundlagen/01 Einstieg/01 Begrüßung.mp4');
      const res = await get(
        `/media/${encodeURIComponent('01 Grundlagen')}/02%20Vertiefung/Bonus.mp4${query(fremd)}`,
      );
      expect(res.status).toBe(403);
    });
  });

  describe('Videos', () => {
    const file = readFileSync(path.join(KURSE, LANG));
    const encoded = encodeURI(`/media/${LANG}`);

    it('Range bytes=1000-1999: 206 mit passenden Headern und Bytes', async () => {
      const res = await get(`${encoded}${query(media(LANG))}`, { Range: 'bytes=1000-1999' });

      expect(res.status).toBe(206);
      expect(res.headers.get('content-length')).toBe('1000');
      expect(res.headers.get('content-range')).toBe(`bytes 1000-1999/${file.length}`);
      expect(Buffer.from(await res.arrayBuffer()).equals(file.subarray(1000, 2000))).toBe(true);
    });

    it('ohne Range: 200 mit Länge, Accept-Ranges, Content-Type, no-cache, ohne gzip', async () => {
      const res = await get(`${encoded}${query(media(LANG))}`, { 'Accept-Encoding': 'gzip' });

      expect(res.status).toBe(200);
      expect(res.headers.get('content-length')).toBe(String(file.length));
      expect(res.headers.get('accept-ranges')).toBe('bytes');
      expect(res.headers.get('content-type')).toBe('video/mp4');
      expect(res.headers.get('cache-control')).toBe('no-cache');
      expect(res.headers.get('content-encoding')).toBeNull();
      await res.arrayBuffer();
    });

    it('Range hinter dem Dateiende: 416', async () => {
      const res = await get(`${encoded}${query(media(LANG))}`, { Range: 'bytes=99999999999-' });
      expect(res.status).toBe(416);
    });

    it('nach dem Scan kommt die Remux-Kopie statt des Originals', async () => {
      const url = `${encodeURI(`/media/${OHNE_FASTSTART}`)}${query(media(OHNE_FASTSTART))}`;
      const original = topLevelAtoms(readFileSync(path.join(KURSE, OHNE_FASTSTART)));
      expect(original.indexOf('moov')).toBeGreaterThan(original.indexOf('mdat'));

      let atoms: string[] = [];
      await expect
        .poll(
          async () => {
            atoms = topLevelAtoms(Buffer.from(await (await get(url)).arrayBuffer()));
            return atoms.indexOf('moov') < atoms.indexOf('mdat');
          },
          { timeout: 60_000, interval: 500 },
        )
        .toBe(true);
      expect(atoms.slice(0, 2)).toEqual(['ftyp', 'moov']);
    });

    it.each([
      ['Pfad mit ..', '/media/..%2F..%2Fetc%2Fpasswd'],
      ['Pfad mit kodiertem ..', '/media/%2e%2e%2f%2e%2e%2fetc%2fpasswd'],
      ['Verzeichnis', '/media/01%20Grundlagen/'],
      ['andere Endung', '/media/04%20Format/01%20X/01%20Film.mkv'],
    ])('%s: 404', async (_name, url) => {
      const res = await get(`${url}${query(media(LANG))}`);
      expect(res.status).toBe(404);
    });

    it('Endung in Großbuchstaben (.MP4): 200 video/mp4', async () => {
      const rel = '.nginx/Gross.MP4';
      const res = await get(`${encodeURI(`/media/${rel}`)}${query(media(rel))}`);
      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toBe('video/mp4');
      await res.arrayBuffer();
    });

    it('fehlende Datei, korrekt signiert: 404', async () => {
      expect((await get(media('01 Grundlagen/Gibt es nicht.mp4'))).status).toBe(404);
    });
  });

  describe('Vorschaubilder und App', () => {
    it('bekanntes Bild: 200 image/jpeg', async () => {
      const rel = '01 Grundlagen/01 Einstieg/01 Begrüßung.mp4.jpg';
      await expect
        .poll(async () => (await get(signMediaUrl('thumbs', rel, now()))).status, {
          timeout: 60_000,
          interval: 500,
        })
        .toBe(200);
      const res = await get(signMediaUrl('thumbs', rel, now()));
      expect(res.headers.get('content-type')).toBe('image/jpeg');
      expect(res.headers.get('cache-control')).toBe('no-cache');
    });

    it('unbekanntes Bild: 404', async () => {
      expect((await get(signMediaUrl('thumbs', 'Gibt es nicht.mp4.jpg', now()))).status).toBe(404);
    });

    it('/api/health geht über nginx an die App: 200', async () => {
      expect((await get('/api/health')).status).toBe(200);
    });
  });
});
