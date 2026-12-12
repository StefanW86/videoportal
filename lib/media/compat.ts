import type { ProbeResult } from './probe';

export type Compat = {
  playable: boolean;
  reason: string | null;
  needsRemux: boolean;
  mime: string;
};

const CONTAINERS = ['mp4', 'm4v', 'mov'];
const PIX_FMTS_8BIT = ['yuv420p', 'yuvj420p'];
const AUDIO_CODECS = ['aac', 'mp3', 'alac'];

/** `probeResult` ist null, wenn ffprobe die Datei nicht lesen konnte. */
export function checkCompat(ext: string, probeResult: ProbeResult | null): Compat {
  const e = ext.toLowerCase();
  const mime = e === 'mov' ? 'video/quicktime' : 'video/mp4';
  const reject = (reason: string): Compat => ({ playable: false, reason, needsRemux: false, mime });

  if (!probeResult) return reject('Datei nicht lesbar');
  if (!CONTAINERS.includes(e))
    return reject(`Container ${e} wird von Safari nicht unterstützt – bitte als MP4 speichern`);
  const { video, audio } = probeResult;
  if (video.codec !== 'h264' && video.codec !== 'hevc')
    return reject(`Videocodec ${video.codec} nicht unterstützt – bitte als H.264 wandeln`);
  if (video.codec === 'h264' && !PIX_FMTS_8BIT.includes(video.pixFmt))
    return reject('10-bit-H.264 nicht unterstützt – bitte als 8-bit wandeln');
  if (audio && !AUDIO_CODECS.includes(audio.codec))
    return reject(`Tonformat ${audio.codec} nicht unterstützt – bitte als AAC wandeln`);
  return {
    playable: true,
    reason: null,
    needsRemux: video.codec === 'hevc' && video.tag === 'hev1',
    mime,
  };
}
