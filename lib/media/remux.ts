import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { ffmpegTo } from './ffmpeg';

/** Verlustfreies Umpacken mit `moov` vorn; `hevcTag` setzt das von Safari verlangte `hvc1`. */
export async function remux(src: string, dest: string, { hevcTag }: { hevcTag: boolean }) {
  await mkdir(path.dirname(dest), { recursive: true });
  const tag = hevcTag ? ['-tag:v', 'hvc1'] : [];
  await ffmpegTo(
    ['-i', src, '-map', '0', '-c', 'copy', '-movflags', '+faststart', ...tag, '-f', 'mp4'],
    `${dest}.tmp-${process.pid}.mp4`,
    dest,
  );
}
