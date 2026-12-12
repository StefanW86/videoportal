/** Nur Pfade dieser Seite; `//x`, `/\x` und `/<Tab>/x` (der URL-Parser entfernt Steuerzeichen) lesen Browser als fremden Host. */
export function safeNext(next: string | null | undefined): string {
  return next && /^\/(?![/\\])(?!.*[\x00-\x1f\x7f])/.test(next) ? next : '/';
}
