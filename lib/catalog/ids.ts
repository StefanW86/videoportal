import { createHash } from 'node:crypto';

/** ID aus Kurs-Ordnername, `Kurs/Kapitel` bzw. rel_path (POSIX-Trenner). */
export const catalogId = (key: string) => createHash('sha1').update(key).digest('hex').slice(0, 12);
