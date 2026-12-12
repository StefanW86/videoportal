import { execFile } from 'node:child_process';
import { rename, rm } from 'node:fs/promises';
import { promisify } from 'node:util';
import { FFMPEG_PATH } from '../paths';

const run = promisify(execFile);

/** ffmpeg schreibt nach `tmp` und benennt erst bei Erfolg nach `dest` um; sonst bleibt nichts liegen. */
export async function ffmpegTo(args: string[], tmp: string, dest: string) {
  try {
    await run(FFMPEG_PATH, ['-nostdin', '-v', 'error', '-y', ...args, tmp]);
    await rename(tmp, dest);
  } catch (error) {
    await rm(tmp, { force: true });
    throw error;
  }
}
