export async function register() {
  // Eigene Datei, damit process.exit nicht in den Edge-Build gerät.
  if (process.env.NEXT_RUNTIME === 'nodejs') (await import('./instrumentation-node')).checkEnv();
}
