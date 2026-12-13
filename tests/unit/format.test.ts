import { expect, test } from 'vitest';
import { formatDuration } from '../../lib/format';

test('formatDuration: m:ss, ab einer Stunde h:mm:ss', () => {
  expect(formatDuration(5)).toBe('0:05');
  expect(formatDuration(605)).toBe('10:05');
  expect(formatDuration(3725)).toBe('1:02:05');
});
