export const SAVE_ERROR = 'Fortschritt konnte nicht gespeichert werden';

export const saveWatched = (videoId: string, watched: boolean): Promise<boolean> =>
  fetch(`/api/watched/${videoId}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ watched }),
  }).then(
    (r) => r.ok,
    () => false,
  );
