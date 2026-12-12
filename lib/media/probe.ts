import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { FFPROBE_PATH } from '../paths';

export type ProbeResult = {
  format: string;
  duration: number;
  video: { codec: string; profile: string; pixFmt: string; tag: string };
  audio: { codec: string } | null;
};

type Stream = {
  codec_type: string;
  codec_name: string;
  profile?: string;
  pix_fmt?: string;
  codec_tag_string?: string;
  disposition?: { attached_pic?: number };
};

const run = promisify(execFile);

/** Wirft bei ffprobe-Fehler oder wenn die Datei keinen Videostream hat. */
export async function probe(file: string): Promise<ProbeResult> {
  const { stdout } = await run(
    FFPROBE_PATH,
    ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file],
    { maxBuffer: 16 * 1024 * 1024 },
  );
  const json = JSON.parse(stdout) as {
    format: { format_name: string; duration?: string };
    streams: Stream[];
  };
  const video = json.streams.find((s) => s.codec_type === 'video' && !s.disposition?.attached_pic);
  if (!video) throw new Error('Kein Videostream');
  const audio = json.streams.find((s) => s.codec_type === 'audio');
  return {
    format: json.format.format_name,
    duration: Number(json.format.duration ?? 0),
    video: {
      codec: video.codec_name,
      profile: video.profile ?? '',
      pixFmt: video.pix_fmt ?? '',
      tag: video.codec_tag_string ?? '',
    },
    audio: audio ? { codec: audio.codec_name } : null,
  };
}
