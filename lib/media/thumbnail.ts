import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { ffmpegTo } from './ffmpeg';

export async function thumbnail(src: string, dest: string, duration: number) {
  await mkdir(path.dirname(dest), { recursive: true });
  const at = Math.min(duration * 0.1, 60);
  await ffmpegTo(
    ['-ss', String(at), '-i', src, '-frames:v', '1', '-vf', 'scale=480:-2', '-q:v', '4'],
    `${dest}.tmp.jpg`,
    dest,
  );
}
