import { afterEach, expect, test, vi } from 'vitest';
import { signMediaUrl } from '../../lib/auth/mediaUrl';

afterEach(() => vi.unstubAllEnvs());

test('signMediaUrl kodiert Segmente und signiert wie nginx secure_link', () => {
  vi.stubEnv('MEDIA_SECRET', 'test');

  const url = signMediaUrl('media', '01 Grundlagen/01 Einstieg/01 Begrüßung.mp4', 1700000000);

  // s per openssl ermittelt (siehe T02-Testfall)
  expect(url).toBe(
    '/media/01%20Grundlagen/01%20Einstieg/01%20Begr%C3%BC%C3%9Fung.mp4?e=1700086400&s=JWgfPEU3cP_mDLGba0U8Ew',
  );
});
