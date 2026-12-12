/** Das nächste abspielbare Element nach `id` in der Kursreihenfolge. */
export function nextPlayableAfter<T extends { id: string; playable: boolean }>(
  list: T[],
  id: string,
): T | null {
  return list.slice(list.findIndex((v) => v.id === id) + 1).find((v) => v.playable) ?? null;
}
