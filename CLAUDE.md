# Videoportal

Next.js 16 + `node:sqlite`, nginx liefert `/media` und `/thumbs` (signierte Links, `secure_link`). Passwort-Login (`proxy.ts` + `requireSession`). iPad (hoch/quer) und iPhone (hoch), Safari, helles Theme, deutsch. Specs: `docs/specs/0001-videoportal-kurse-streamen.md`, `0002-redesign-glas-und-licht.md`. Design „Glas & Licht“: `docs/design/0002-glas-und-licht.html` (Artboards iPad/iPhone).

| Zweck                                           | Befehl                                            |
| ----------------------------------------------- | ------------------------------------------------- |
| Dev (3240, ohne Videos)                         | `npm run dev`                                     |
| Tests / Lint / Typecheck                        | `npm test` / `npm run lint` / `npm run typecheck` |
| Build für E2E (nur nach Produktivcode-Änderung) | `npm run e2e:build`                               |
| E2E (Geräte `ipad-hoch`, `ipad-quer`, `iphone`) | `npm run e2e [-- --project=ipad-hoch <datei>]`    |
| E2E-DB zurücksetzen / Branch abräumen           | `npm run e2e:reset` / `npm run e2e:clean`         |
| Alles prüfen                                    | `npm run check`                                   |
| Passwort-Hash                                   | `npm run password-hash`                           |

- E2E: Compose-Stack je Gerät + Playwright-Browser per `run-server` im Docker (v1.66.0), Ports frei ermittelt durch `scripts/e2e.sh`; Server nie von Hand starten. ffmpeg auf dem Host nötig (Fixtures). E2E-Login: Testpasswort `e2e-passwort`, `storageState` je Gerät. `*.allein.spec.ts` (ändern geräteweit sichtbaren Fortschritt) laufen im Projekt `<gerät>-allein` nach allen übrigen Tests des Geräts (gezielt: `--project=<gerät>-allein`); Specs importieren `test` aus `tests/e2e/helpers.ts`, wenn sie Videoseiten öffnen.
- Vorschau: `HOST_PORT=<frei> docker compose --env-file .env.preview -p videoportal-preview-<branch> up -d` (`.env.preview` gitignored, Secrets + Hash) → `http://192.168.178.222:<port>`; Prod: `~/videoportal`, Port 8098 (nginx 8080, LAN: echte Client-IP) und `https://video.wendrich.online` (cloudflared, Profil `tunnel`, → `http://web:80`, übernimmt `CF-Connecting-IP`). Repo öffentlich: keine Secrets committen.
- Integration: main, merge
- Nicht im Umfang: mehrere Nutzer, Transcoding, HLS, Upload, Desktop/Android, Dunkelmodus.
- Akzeptierte Risiken: LAN per HTTP; Medien-Links 24 h ohne Cookie gültig (AirPlay); Login-Sperre nur im Speicher.
