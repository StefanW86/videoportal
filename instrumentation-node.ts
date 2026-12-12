export function checkEnv() {
  const missing = ['APP_PASSWORD_HASH', 'SESSION_SECRET', 'MEDIA_SECRET'].filter(
    (name) => !process.env[name],
  );
  if (!missing.length) return;
  console.error(
    `Videoportal startet nicht: ${missing.join(', ')} fehlt (siehe .env.example, Hash per npm run password-hash).`,
  );
  // Ein Fehler in register() wird von Next nur geloggt, der Server liefe weiter.
  process.exit(1);
}
