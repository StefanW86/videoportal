import { expect, test } from 'vitest';
import { checkCompat } from '../../lib/media/compat';
import type { ProbeResult } from '../../lib/media/probe';

const probeOf = (over: Partial<ProbeResult> = {}): ProbeResult => ({
  format: 'mov,mp4,m4a,3gp,3g2,mj2',
  duration: 10,
  video: { codec: 'h264', profile: 'High', pixFmt: 'yuv420p', tag: 'avc1' },
  audio: { codec: 'aac' },
  ...over,
});

test('H.264 yuv420p + AAC in mp4 ist abspielbar', () => {
  expect(checkCompat('mp4', probeOf())).toEqual({
    playable: true,
    reason: null,
    needsRemux: false,
    mime: 'video/mp4',
  });
});

test('yuvj420p, MP3, ALAC und kein Ton sind abspielbar; mov liefert video/quicktime', () => {
  expect(checkCompat('mov', probeOf({ audio: null })).mime).toBe('video/quicktime');
  for (const audio of [{ codec: 'mp3' }, { codec: 'alac' }, null]) {
    expect(checkCompat('m4v', probeOf({ audio })).playable).toBe(true);
  }
  const video = { codec: 'h264', profile: 'High', pixFmt: 'yuvj420p', tag: 'avc1' };
  expect(checkCompat('mp4', probeOf({ video })).playable).toBe(true);
});

test('HEVC mit Tag hev1 ist abspielbar und braucht Remux, mit hvc1 nicht', () => {
  const hevc = (tag: string) =>
    probeOf({ video: { codec: 'hevc', profile: 'Main', pixFmt: 'yuv420p', tag } });
  expect(checkCompat('mp4', hevc('hev1'))).toMatchObject({ playable: true, needsRemux: true });
  expect(checkCompat('mp4', hevc('hvc1'))).toMatchObject({ playable: true, needsRemux: false });
});

test('Regel 1: ffprobe-Fehler', () => {
  expect(checkCompat('mp4', null)).toMatchObject({
    playable: false,
    reason: 'Datei nicht lesbar',
    needsRemux: false,
  });
});

test('Regel 2: Container', () => {
  expect(checkCompat('MKV', probeOf())).toMatchObject({
    playable: false,
    reason: 'Container mkv wird von Safari nicht unterstützt – bitte als MP4 speichern',
  });
});

test('Regel 3: Videocodec', () => {
  const video = { codec: 'vp9', profile: '', pixFmt: 'yuv420p', tag: '' };
  expect(checkCompat('mp4', probeOf({ video })).reason).toBe(
    'Videocodec vp9 nicht unterstützt – bitte als H.264 wandeln',
  );
});

test('Regel 4: H.264 mit 10 bit', () => {
  const video = { codec: 'h264', profile: 'High 10', pixFmt: 'yuv420p10le', tag: 'avc1' };
  expect(checkCompat('mp4', probeOf({ video })).reason).toBe(
    '10-bit-H.264 nicht unterstützt – bitte als 8-bit wandeln',
  );
});

test('Regel 5: Tonformat', () => {
  expect(checkCompat('mp4', probeOf({ audio: { codec: 'ac3' } })).reason).toBe(
    'Tonformat ac3 nicht unterstützt – bitte als AAC wandeln',
  );
});

test('es gilt die erste zutreffende Regel', () => {
  const video = { codec: 'vp9', profile: '', pixFmt: 'yuv420p', tag: '' };
  expect(checkCompat('mkv', probeOf({ video, audio: { codec: 'opus' } })).reason).toMatch(
    /^Container mkv/,
  );
});
