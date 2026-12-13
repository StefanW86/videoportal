# Videoportal

Kurse aus einem Ordner im Browser streamen (Safari auf iPad und iPhone). Next.js + SQLite, nginx liefert die Videos.

## Kurse ablegen

Kursordner: `~/videoportal/kurse` (wird beim ersten Start angelegt), Namensschema:

```
01 Kurs/01 Kapitel/01 Titel.mp4
```

Formate: MP4 mit H.264 (8 bit) oder HEVC und AAC-Ton. Danach in der App „Neu einlesen“ tippen.

## URLs

- LAN: http://192.168.178.222:8098
- Tunnel: https://video.wendrich.online

## Betrieb

Einrichtung in `~/videoportal` (`.env`, Rechte 600, Vorlage `.env.example`):

1. Passwort setzen: `npm run password-hash` im Dev-Checkout (`~/dev/videoportal`, nicht im Prod-Checkout) ausführen, die Ausgabe als `APP_PASSWORD_HASH` in `.env` eintragen.
2. `SESSION_SECRET` und `MEDIA_SECRET` je mit `openssl rand -hex 32` erzeugen.
3. Tunnel: `COMPOSE_PROFILES=tunnel` und `TUNNEL_TOKEN` in `.env`; Public Hostname im Cloudflare-Dashboard auf `http://web:80`.
4. `docker compose up -d --build`

Deploy: Push auf `main` → GitHub Actions (Lint, Typecheck, Tests) → `swdhomelab/deploy` baut und startet neu.

## Entwicklung

Befehle siehe `CLAUDE.md` (`npm run dev`, `npm test`, `npm run check`).
