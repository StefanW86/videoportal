import type { DatabaseSync } from 'node:sqlite';
import { getDb } from '../db';
import { nextPlayableAfter } from './next';

export type VideoItem = {
  id: string;
  relPath: string;
  nr: number | null;
  title: string;
  duration: number | null;
  playable: boolean;
  reason: string | null;
  needsRemux: boolean;
  remuxDone: boolean;
  thumbDone: boolean;
  mime: string;
  position: number;
  watched: boolean;
  /** Letzte Fortschrittsänderung in Unix-Sekunden (gespeichert in ms), ohne Fortschritt `null`. */
  updatedAt: number | null;
  courseId: string;
  courseTitle: string;
  chapterId: string;
  chapterNr: number | null;
  chapterTitle: string;
};

export type CourseSummary = {
  id: string;
  nr: number | null;
  title: string;
  total: number;
  watched: number;
  /** Mindestens ein abspielbares Video begonnen oder gesehen. */
  started: boolean;
  coverRelPath: string | null;
};

export type CourseDetail = {
  id: string;
  nr: number | null;
  title: string;
  chapters: { id: string; nr: number | null; title: string; videos: VideoItem[] }[];
};

const VIDEO_SELECT = `
  SELECT v.id, v.rel_path AS relPath, v.nr, v.title, v.duration, v.playable, v.reason,
    v.needs_remux AS needsRemux, v.remux_done AS remuxDone, v.thumb_done AS thumbDone, v.mime,
    COALESCE(p.position, 0) AS position, COALESCE(p.watched, 0) AS watched, p.updated_at / 1000 AS updatedAt,
    c.id AS courseId, c.title AS courseTitle,
    ch.id AS chapterId, ch.nr AS chapterNr, ch.title AS chapterTitle
  FROM video v
  JOIN chapter ch ON ch.id = v.chapter_id
  JOIN course c ON c.id = ch.course_id
  LEFT JOIN progress p ON p.rel_path = v.rel_path`;

type VideoRow = Omit<VideoItem, 'playable' | 'needsRemux' | 'remuxDone' | 'thumbDone' | 'watched'> &
  Record<'playable' | 'needsRemux' | 'remuxDone' | 'thumbDone' | 'watched', number>;

const toVideo = (r: VideoRow): VideoItem => ({
  ...r,
  playable: !!r.playable,
  needsRemux: !!r.needsRemux,
  remuxDone: !!r.remuxDone,
  thumbDone: !!r.thumbDone,
  watched: !!r.watched,
});

export function listCourses(db: DatabaseSync = getDb()): CourseSummary[] {
  const rows = db
    .prepare(
      `SELECT c.id, c.nr, c.title,
        (SELECT count(*) FROM video v JOIN chapter ch ON ch.id = v.chapter_id WHERE ch.course_id = c.id AND v.playable = 1) AS total,
        (SELECT count(*) FROM video v JOIN chapter ch ON ch.id = v.chapter_id
          JOIN progress p ON p.rel_path = v.rel_path AND p.watched = 1 WHERE ch.course_id = c.id AND v.playable = 1) AS watched,
        EXISTS (SELECT 1 FROM video v JOIN chapter ch ON ch.id = v.chapter_id
          JOIN progress p ON p.rel_path = v.rel_path AND (p.position > 0 OR p.watched = 1)
          WHERE ch.course_id = c.id AND v.playable = 1) AS started,
        (SELECT v.rel_path FROM video v JOIN chapter ch ON ch.id = v.chapter_id
          WHERE ch.course_id = c.id AND v.playable = 1 AND v.thumb_done = 1 ORDER BY ch.sort, v.sort LIMIT 1) AS coverRelPath
       FROM course c ORDER BY c.sort`,
    )
    .all() as (Omit<CourseSummary, 'started'> & { started: number })[];
  return rows.map((r) => ({ ...r, started: !!r.started }));
}

export function courseVideos(courseId: string, db: DatabaseSync = getDb()): VideoItem[] {
  return (
    db
      .prepare(`${VIDEO_SELECT} WHERE c.id = ? ORDER BY ch.sort, v.sort`)
      .all(courseId) as VideoRow[]
  ).map(toVideo);
}

/** Begonnene, nicht gesehene Videos, zuletzt gespielte zuerst. */
export function continueWatching(limit = 3, db: DatabaseSync = getDb()): VideoItem[] {
  return (
    db
      .prepare(
        `${VIDEO_SELECT} WHERE v.playable = 1 AND p.position > 0 AND p.watched = 0
         ORDER BY p.updated_at DESC LIMIT ?`,
      )
      .all(limit) as VideoRow[]
  ).map(toVideo);
}

export function getCourse(id: string, db: DatabaseSync = getDb()): CourseDetail | null {
  const course = db.prepare('SELECT id, nr, title FROM course WHERE id = ?').get(id) as
    Omit<CourseDetail, 'chapters'> | undefined;
  if (!course) return null;
  const chapters: CourseDetail['chapters'] = [];
  for (const video of courseVideos(id, db)) {
    let chapter = chapters.at(-1);
    if (chapter?.id !== video.chapterId) {
      chapter = { id: video.chapterId, nr: video.chapterNr, title: video.chapterTitle, videos: [] };
      chapters.push(chapter);
    }
    chapter.videos.push(video);
  }
  return { id: course.id, nr: course.nr, title: course.title, chapters };
}

export function getVideo(id: string, db: DatabaseSync = getDb()): VideoItem | null {
  const row = db.prepare(`${VIDEO_SELECT} WHERE v.id = ?`).get(id) as VideoRow | undefined;
  return row ? toVideo(row) : null;
}

export function nextPlayable(videoId: string, db: DatabaseSync = getDb()): VideoItem | null {
  const video = getVideo(videoId, db);
  if (!video) return null;
  return nextPlayableAfter(courseVideos(video.courseId, db), videoId);
}
