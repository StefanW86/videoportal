/** Nur Pfade dieser Seite; `//x` und `/\x` lesen Browser als fremden Host. */
export function safeNext(next: string | null | undefined): string {
  return next && /^\/(?![/\\])/.test(next) ? next : '/';
}
