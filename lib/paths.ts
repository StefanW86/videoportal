import path from 'node:path';

export const KURSE_DIR = process.env.KURSE_DIR ?? '/kurse';
export const DATA_DIR = process.env.DATA_DIR ?? '/data';
export const FFMPEG_PATH = process.env.FFMPEG_PATH ?? 'ffmpeg';
export const FFPROBE_PATH = process.env.FFPROBE_PATH ?? 'ffprobe';

export const remuxPath = (rel: string) => path.join(DATA_DIR, 'cache', 'remux', rel);
export const thumbPath = (rel: string) => path.join(DATA_DIR, 'cache', 'thumbs', `${rel}.jpg`);
