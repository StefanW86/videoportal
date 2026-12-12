import { existsSync, readdirSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { tx } from '../db';
import { checkCompat } from '../media/compat';
import { hasFaststart } from '../media/faststart';
import { probe, type ProbeResult } from '../media/probe';
import { remuxPath, thumbPath } from '../paths';
import { catalogId } from './ids';
import { byName, parseName, VIDEO_EXTENSIONS } from './parseName';

export type SyncProgress = { phase: 'einlesen' | 'analysieren'; done: number; total: number };
export type SyncResult = { added: number; changed: number; removed: number };

type ScannedVideo = {
  file: string;
  rel: string;
  name: string;
  ext: string;
  size: number;
  mtime: number;
  sort: number;
};
type ScannedChapter = { id: string; dir: string; name: string; videos: ScannedVideo[] };
type ScannedCourse = { id: string; dir: string; chapters: ScannedChapter[] };
type Analysis = {
  duration: number | null;
  playable: boolean;
  reason: string | null;
  needsRemux: boolean;
  mime: string;
};

const GENERAL = 'Allgemein';

function entries(dir: string) {
  return readdirSync(dir)
    .filter((name) => !name.startsWith('.'))
    .sort(byName)
    .flatMap((name) => {
      const full = path.join(dir, name);
      try {
        return [{ name, full, stat: statSync(full) }];
      } catch {
        return []; // kaputter Symlink oder zwischenzeitlich gelöscht
      }
    });
}

function scanVideos(dir: string, relDir: string): ScannedVideo[] {
  return entries(dir)
    .filter(
      (e) =>
        e.stat.isFile() && VIDEO_EXTENSIONS.includes(path.extname(e.name).slice(1).toLowerCase()),
    )
    .map((e, sort) => ({
      file: e.full,
      rel: `${relDir}/${e.name}`,
      name: e.name,
      ext: path.extname(e.name).slice(1).toLowerCase(),
      size: e.stat.size,
      mtime: Math.floor(e.stat.mtimeMs),
      sort,
    }));
}

function scan(kurseDir: string): ScannedCourse[] {
  if (!existsSync(kurseDir)) return [];
  const courses: ScannedCourse[] = [];
  for (const course of entries(kurseDir).filter((e) => e.stat.isDirectory())) {
    const chapters: ScannedChapter[] = [];
    const general = scanVideos(course.full, course.name);
    if (general.length)
      chapters.push({ id: catalogId(`${course.name}/`), dir: '', name: GENERAL, videos: general });
    for (const chapter of entries(course.full).filter((e) => e.stat.isDirectory())) {
      const videos = scanVideos(chapter.full, `${course.name}/${chapter.name}`);
      if (videos.length)
        chapters.push({
          id: catalogId(`${course.name}/${chapter.name}`),
          dir: chapter.name,
          name: chapter.name,
          videos,
        });
    }
    if (chapters.length) courses.push({ id: catalogId(course.name), dir: course.name, chapters });
  }
  return courses;
}

async function analyze(video: ScannedVideo): Promise<Analysis> {
  let result: ProbeResult | null = null;
  let faststart = false;
  try {
    result = await probe(video.file);
    faststart = hasFaststart(video.file);
  } catch {
    // ffprobe- oder Lesefehler gilt als „Datei nicht lesbar“ (checkCompat)
    result = null;
  }
  const compat = checkCompat(video.ext, result);
  return {
    duration: result?.duration ?? null,
    playable: compat.playable,
    reason: compat.reason,
    needsRemux: compat.playable && (compat.needsRemux || !faststart),
    mime: compat.mime,
  };
}

export async function syncCatalog(
  db: DatabaseSync,
  kurseDir: string,
  { onProgress }: { onProgress?: (progress: SyncProgress) => void } = {},
): Promise<SyncResult> {
  const courses = scan(kurseDir);
  const videos = courses.flatMap((c) => c.chapters.flatMap((ch) => ch.videos));
  const known = new Map(
    (
      db.prepare('SELECT rel_path, size, mtime FROM video').all() as {
        rel_path: string;
        size: number;
        mtime: number;
      }[]
    ).map((r) => [r.rel_path, r]),
  );

  const stale = videos.filter((v) => {
    const row = known.get(v.rel);
    return !row || row.size !== v.size || row.mtime !== v.mtime;
  });
  const analyses = new Map<string, Analysis>();
  for (const video of stale) {
    onProgress?.({ phase: 'analysieren', done: analyses.size, total: stale.length });
    analyses.set(video.rel, await analyze(video));
  }
  if (stale.length) onProgress?.({ phase: 'analysieren', done: stale.length, total: stale.length });

  const present = new Set(videos.map((v) => v.rel));
  const removed = [...known.keys()].filter((rel) => !present.has(rel));

  tx(db, () => {
    const upsertCourse = db.prepare(
      `INSERT INTO course (id, dir, nr, title, sort) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET nr = excluded.nr, title = excluded.title, sort = excluded.sort`,
    );
    const upsertChapter = db.prepare(
      `INSERT INTO chapter (id, course_id, dir, nr, title, sort) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET nr = excluded.nr, title = excluded.title, sort = excluded.sort`,
    );
    const upsertVideo = db.prepare(
      `INSERT INTO video (id, chapter_id, rel_path, nr, title, sort, size, mtime, duration, playable, reason, needs_remux, mime)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET chapter_id = excluded.chapter_id, nr = excluded.nr, title = excluded.title,
         sort = excluded.sort, size = excluded.size, mtime = excluded.mtime, duration = excluded.duration,
         playable = excluded.playable, reason = excluded.reason, needs_remux = excluded.needs_remux,
         mime = excluded.mime, remux_done = 0, thumb_done = 0`,
    );
    const reorderVideo = db.prepare(
      'UPDATE video SET chapter_id = ?, nr = ?, title = ?, sort = ? WHERE id = ?',
    );

    let done = 0;
    courses.forEach((course, courseSort) => {
      const parsed = parseName(course.dir);
      upsertCourse.run(course.id, course.dir, parsed.nr, parsed.title, courseSort);
      course.chapters.forEach((chapter, chapterSort) => {
        const chapterName = chapter.dir ? parseName(chapter.dir) : { nr: null, title: GENERAL };
        upsertChapter.run(
          chapter.id,
          course.id,
          chapter.dir,
          chapterName.nr,
          chapterName.title,
          chapterSort,
        );
        for (const video of chapter.videos) {
          onProgress?.({ phase: 'einlesen', done: done++, total: videos.length });
          const { nr, title } = parseName(video.name);
          const id = catalogId(video.rel);
          const a = analyses.get(video.rel);
          if (a)
            upsertVideo.run(
              id,
              chapter.id,
              video.rel,
              nr,
              title,
              video.sort,
              video.size,
              video.mtime,
              a.duration,
              Number(a.playable),
              a.reason,
              Number(a.needsRemux),
              a.mime,
            );
          else reorderVideo.run(chapter.id, nr, title, video.sort, id);
        }
      });
    });
    onProgress?.({ phase: 'einlesen', done: videos.length, total: videos.length });

    for (const rel of removed) {
      db.prepare('DELETE FROM video WHERE rel_path = ?').run(rel);
      db.prepare('DELETE FROM progress WHERE rel_path = ?').run(rel);
    }
    db.prepare('DELETE FROM chapter WHERE id NOT IN (SELECT chapter_id FROM video)').run();
    db.prepare('DELETE FROM course WHERE id NOT IN (SELECT course_id FROM chapter)').run();
  });

  for (const rel of [...removed, ...stale.map((v) => v.rel)]) {
    rmSync(remuxPath(rel), { force: true });
    rmSync(thumbPath(rel), { force: true });
  }

  const added = stale.filter((v) => !known.has(v.rel)).length;
  return { added, changed: stale.length - added, removed: removed.length };
}
