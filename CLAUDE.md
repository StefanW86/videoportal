# Videoportal

Next.js 16 + `node:sqlite`, nginx liefert `/media` und `/thumbs`. Nur iPad Safari, helles Theme, deutsch. Spec: `docs/specs/0001-videoportal-kurse-streamen.md`.

| Zweck | Befehl |
|---|---|
| Dev (3240, ohne Videos) | `npm run dev` |
| Tests / Lint / Typecheck | `npm test` / `npm run lint` / `npm run typecheck` |
| Build für E2E (nur nach Produktivcode-Änderung) | `npm run e2e:build` |
| E2E (Geräte `ipad-hoch`, `ipad-quer`) | `npm run e2e [-- --project=ipad-hoch <datei>]` |
| E2E-DB zurücksetzen / Branch abräumen | `npm run e2e:reset` / `npm run e2e:clean` |
| Alles prüfen | `npm run check` |

- E2E: Compose-Stack je Gerät + Playwright-Browser per `run-server` im Docker (v1.66.0), Ports frei ermittelt durch `scripts/e2e.sh`; Server nie von Hand starten. ffmpeg auf dem Host nötig (Fixtures).
- Vorschau: `HOST_PORT=<frei> docker compose -p videoportal-preview-<branch> up -d` → `http://192.168.178.222:<port>`; Prod: `~/videoportal`, Port 8098.
- Integration: main, merge
- Nicht im Umfang: Login, Internet/HTTPS, Transcoding, HLS, Upload, andere Geräte, Dunkelmodus.
- Akzeptierte Risiken: kein Login, nur LAN per HTTP.
