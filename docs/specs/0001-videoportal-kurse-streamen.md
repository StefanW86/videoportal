# 0001 – Spec: Videoportal – Videokurse im LAN aufs iPad streamen

- **Status:** Ready · **Datum:** 2026-12-12
- **Quelle:** [Plan 0001](../plans/0001-videoportal-kurse-streamen.md) · **Fortschritt:** [tasks.json](0001-videoportal-kurse-streamen.tasks.json)
- **Größe:** groß (9 Aufgaben, 4 Schichten, neues Projekt, > 800 Zeilen, Deploy) → Orchestrator + Subagenten
- **Umsetzung:** Skill `stefan:implement`, Branch `feature/0001-videoportal-kurse-streamen`
- **Vorab vom Nutzer:**
  - ffmpeg/ffprobe auf dem Server installieren: `sudo apt install -y ffmpeg` (Tests und Testvideos brauchen es; Prod-Image bringt eigenes mit).
  - GitHub-Repo `StefanW86/videoportal` (privat) anlegen oder Claude das Anlegen per `gh` erlauben; Secret `DEPLOY_DISPATCH_TOKEN` im Repo hinterlegen (wie bei Banking). Erst für T09 nötig.

## 1. Umfang
Web-App, die Kurse aus einem read-only gemounteten Ordner einliest und ans iPad (Safari) streamt: Kursübersicht, Kursseite, Player mit AirPlay/Vollbild (nativ), ±10 s, Tempo, Weiter, Fortschritt, Autoplay.
**Nicht im Umfang:** Internet/Cloudflare/HTTPS, Login/Profile, Transcoding, HLS, Upload/Dateiverwaltung, Watcher/periodischer Scan, PWA, andere Geräte als iPad, Dunkelmodus, Design-Canvas.
**Bewusst akzeptierte Risiken:** kein Login, nur LAN per HTTP; jeder im LAN kann Videos sehen und Scan auslösen.

## 2. Stack, Plattformen, Struktur
- Next.js 16.5.1 (App Router, `output: 'standalone'`), React 19.3, TypeScript, Node 26 (`node:26-slim`).
- SQLite über `node:sqlite` (Import `DatabaseSync`; `@types/node` kennt den Alias `Database` noch nicht), rohes SQL, kein ORM.
- Tailwind CSS 4.3 + shadcn/ui (CLI `shadcn` 4.x), nur helles Theme.
- ffmpeg/ffprobe: Prod per `apt` im App-Image; Pfade über `FFMPEG_PATH`/`FFPROBE_PATH` (Default `ffmpeg`/`ffprobe`).
- nginx (`nginx:1-alpine`) vor Next: liefert `/media/*` und `/thumbs/*` direkt aus (Next entfernt `Content-Length` aus Route-Handler-Antworten), alles andere Proxy auf die App.
- Tests: Vitest 5.1 (Unit/Integration, auf dem Host), Playwright 1.66.0 (E2E, Browser per `run-server` im Container `mcr.microsoft.com/playwright:v1.66.0-noble`, Host verbindet per `connectOptions.wsEndpoint`), ESLint 10, Prettier.
- **Plattformen:** iPad, Safari, hoch und quer. **Test-Geräte:** Playwright-Projekte `ipad-hoch` (`devices['iPad (gen 11)']`, WebKit, Touch) und `ipad-quer` (`devices['iPad (gen 11) landscape']`).
- **Projektstruktur** (legt T01 an):
  ```
  app/                 Seiten (/, /kurs/[kursId], /video/[videoId]) und Route-Handler (app/api/*)
  components/          eigene Komponenten; components/ui/ = shadcn
  lib/                 Fachlogik: db.ts (Schema+Migration), catalog/ (Einlesen), media/ (ffprobe, Remux, Thumbs), scan/ (Job), progress.ts, settings.ts
  instrumentation.ts   startet Scan beim Serverstart
  nginx/nginx.conf     Auslieferung /media, /thumbs, Proxy
  scripts/             fixtures.ts (Testvideos), e2e.sh, e2e-server.sh, pw-browser.sh, check.sh
  tests/unit, tests/integration   Vitest (*.test.ts)
  tests/e2e            Playwright (*.spec.ts), tests/fixtures/kurse (generiert, gitignored)
  Dockerfile, compose.yaml
  ```

| Zweck | Befehl |
|---|---|
| Install | `npm ci` |
| Dev (Port 3240, ohne nginx → Videos laufen nur im Compose-Stack) | `npm run dev` |
| Alle Tests / Einzeltest | `npm test` / `npx vitest run <datei> --reporter=dot --silent=passed-only` |
| Lint / Typecheck / Format | `npm run lint` / `npm run typecheck` / `npm run format:check` |
| Build (App-Image + nginx) | `npm run e2e:build` (= `docker compose build` mit E2E-Projektnamen) |
| Testvideos erzeugen (idempotent) | `npm run fixtures` |
| E2E (alle Geräte / eines) | `npm run e2e` / `npm run e2e -- --project=ipad-hoch <datei>` |
| E2E-DB zurücksetzen / Branch-Umgebung abräumen | `npm run e2e:reset` / `npm run e2e:clean` |
| Prüfen (Lint, Typecheck, Unit, E2E, nur Fehler + Zusammenfassung) | `npm run check [-- <e2e-dateien>]` |

## 3. Datenmodell
Datei `/data/videoportal.db` (WAL). Konstante Pfade: Kurse `KURSE_DIR` (Default `/kurse`), Daten `DATA_DIR` (Default `/data`), Cache `DATA_DIR/cache/remux/<rel>` und `DATA_DIR/cache/thumbs/<rel>.jpg` (`<rel>` = relativer Pfad im Kursordner).
```sql
course   (id TEXT PK, dir TEXT UNIQUE, nr INT NULL, title TEXT, sort INT)
chapter  (id TEXT PK, course_id TEXT → course ON DELETE CASCADE, dir TEXT, nr INT NULL, title TEXT, sort INT)
video    (id TEXT PK, chapter_id TEXT → chapter ON DELETE CASCADE, rel_path TEXT UNIQUE, nr INT NULL, title TEXT, sort INT,
          size INT, mtime INT, duration REAL NULL, playable INT, reason TEXT NULL,
          needs_remux INT, remux_done INT DEFAULT 0, thumb_done INT DEFAULT 0, mime TEXT)
progress (rel_path TEXT PK, position REAL DEFAULT 0, duration REAL NULL, watched INT DEFAULT 0, updated_at INT)
setting  (key TEXT PK, value TEXT)           -- 'playbackRate'
```
- `id` = erste 12 Hex-Zeichen von SHA-1 über den relativen Pfad (Kurs: Ordnername, Kapitel: Kurs/Kapitel, Video: rel_path) → stabil über Scans, URL-tauglich.
- `progress` hängt am Pfad, nicht an `video` (überlebt das Neuaufbauen der Katalogtabellen); verwaiste Zeilen löscht der Scan.
- `sort`: erst Nummer aufsteigend, dann Einträge ohne Nummer alphabetisch (`localeCompare` de, numeric).

## 4. Schnittstellen
- `GET /media/<rel>` (nginx): Cache-Kopie vor Original; 200/206 mit `Accept-Ranges: bytes`, `Content-Length`, `Content-Range`, MIME `video/mp4` (`.mov` → `video/quicktime`); 416 bei ungültigem Range; 404 für fehlende Dateien, Pfade mit `..`, Verzeichnisse, nicht freigegebene Endungen (nur `mp4`, `m4v`, `mov`). `<rel>` je Segment URL-kodiert.
- `GET /thumbs/<rel>.jpg` (nginx): Vorschaubild aus Cache, sonst 404 (UI zeigt Platzhalter).
- `GET /api/health` → `200 {ok:true}`.
- `GET /api/scan` → `{state:'idle'|'running'|'done'|'error', phase?:'einlesen'|'analysieren'|'umpacken'|'vorschau', done:number, total:number, finishedAt?, counts?:{courses,videos,unplayable}, error?}`.
- `POST /api/scan` → startet Scan: `202` + Status; läuft schon einer: `409` + Status (kein zweiter Lauf).
- `POST /api/progress/<videoId>` Body `{position:number, duration:number}` → `204`; unbekannte ID `404`; ungültige Zahlen (negativ, NaN, position > duration + 1) `400`. POST, damit `navigator.sendBeacon` geht.
- `PUT /api/watched/<videoId>` Body `{watched:boolean}` → `204`; `false` setzt auch `position` auf 0.
- `PUT /api/settings` Body `{playbackRate}` → `204`; nur Werte aus {0.75,1,1.25,1.5,1.75,2}, sonst `400`.
- Lesen geschieht in Server Components über `lib/` (keine Lese-API).

## 5. Anforderungen
**Einlesen**
- **REQ-01** Struktur `/kurse/<Kurs>/<Kapitel>/<Video>`. Präfix `^\d{1,3}` gefolgt von Trenner (Leerzeichen, `-`, `_`, `.`, auch mehrere) = Nummer, Rest (ohne Endung, getrimmt) = Titel. Reihenfolge nach `sort` (Abschnitt 3).
- **REQ-02** Ordner/Dateien ohne Nummer erscheinen am Ende ihrer Ebene mit Hinweis „ohne Nummer“. Videos direkt im Kursordner bilden ein Kapitel „Allgemein“ an erster Stelle. Versteckte Dateien (`.`-Präfix) und Nicht-Video-Dateien werden ignoriert. Videoendungen: `mp4, m4v, mov, mkv, webm, avi`.
- **REQ-03** Abspielbar = Container mp4/mov-Familie (Endung mp4/m4v/mov) **und** Video H.264 8 bit 4:2:0 oder HEVC **und** Ton AAC, MP3, ALAC oder kein Ton. Sonst `playable=0` mit Grund, genau einer, erste zutreffende Regel: „Container <ext> wird von Safari nicht unterstützt – bitte als MP4 speichern“, „Videocodec <codec> nicht unterstützt – bitte als H.264 wandeln“, „10-bit-H.264 nicht unterstützt – bitte als 8-bit wandeln“, „Tonformat <codec> nicht unterstützt – bitte als AAC wandeln“, „Datei nicht lesbar“ (ffprobe-Fehler).
- **REQ-04** Faststart-Prüfung über Top-Level-Atome (Größe uint32 BE + Typ; Größe 1 → 64-bit, 0 → bis Dateiende): `moov` nach `mdat` → `needs_remux`. Ebenso HEVC mit Tag `hev1`. Remux: `ffmpeg -i <src> -map 0 -c copy -movflags +faststart [-tag:v hvc1] <tmp>` im Cache, dann atomar umbenennen. Bis dahin liefert nginx das Original. Der Kursordner wird nie beschrieben.
- **REQ-05** Vorschaubild je abspielbarem Video: Bild bei 10 % der Dauer (höchstens 60 s), JPEG 480 px breit. Kursbild = Vorschaubild des ersten abspielbaren Videos; fehlt es → Platzhalter.
- **REQ-06** Scan beim Serverstart und per Button „Neu einlesen“, im Hintergrund, höchstens einer gleichzeitig. Phasen einlesen → analysieren (nur neue/geänderte Dateien, erkannt an size+mtime) → umpacken → vorschau, Fortschritt `done/total`. Geänderte Datei: Cache-Kopie und Vorschaubild verwerfen, neu erzeugen. Entfernte Datei: Katalogzeile, `progress`-Zeile, Cache-Dateien löschen. Fehler bei einer Datei → Grund „Datei nicht lesbar“, Scan läuft weiter. Ein Absturz des Scans setzt `state='error'` mit Meldung; der Katalog bleibt im Stand vor dem Scan (Katalog-Abgleich in einer Transaktion).
- **REQ-07** Fehlt `/kurse` oder ist er leer: Startseite zeigt „Noch keine Kurse“ mit Pfad `/kurse` (Host: `./kurse`) und Beispiel `01 Grundlagen/01 Einstieg/01 Begrüßung.mp4`.

**Auslieferung**
- **REQ-08** Videos und Vorschaubilder kommen per nginx gemäß Abschnitt 4; Spulen bzw. Tempowechsel erzeugen Range-Requests statt Komplettdownload.

**Ansichten**
- **REQ-09** Startseite: Kopfzeile „Videoportal“ mit Button „Neu einlesen“ und Scan-Status (läuft: „Einlesen … 12/40“ + Fortschrittsbalken, aktualisiert alle 2 s; fertig: „Zuletzt eingelesen <Datum Uhrzeit>“; Fehler: Meldung). Nach Scan-Ende lädt die Seite die Daten neu. Bereich „Weiterschauen“ (bis 3 Videos mit `0 < position`, nicht gesehen, neueste `updated_at` zuerst; Bild, Kurs, Titel, Restzeit) – fehlt, wenn leer. Kursraster: Bild, Titel, „x von y gesehen“, Fortschrittsbalken; Tap auf die ganze Karte öffnet den Kurs.
- **REQ-10** Kursseite: Zurück zur Startseite, Kurstitel, Gesamtfortschritt, Button „Fortsetzen“ (erstes begonnenes, sonst erstes ungesehenes abspielbares Video; alles gesehen → „Von vorn“ = erstes Video). Kapitel in Reihenfolge mit „x/y“; je Video Zeile mit Vorschaubild, Nummer, Titel, Dauer (`m:ss` bzw. `h:mm:ss`), Status (Häkchen gesehen / Balken mit Position / nichts). Ganze Zeile tippbar. Nicht abspielbare Videos ausgegraut, nicht tippbar, mit Grund. Hinweis „ohne Nummer“ als Badge.
- **REQ-11** Player-Seite `/video/<id>`: Zurück zum Kurs, Titel, Kapitel; `<video controls playsinline preload="metadata" x-webkit-airplay="allow">` (AirPlay, Vollbild, Schieber nativ). Darunter Leiste: „−10 s“, „+10 s“ (auf 0 bzw. Dauer begrenzt), Tempo-Auswahl, „Weiter“ (nächstes abspielbares Video im Kurs; am Ende deaktiviert), Schalter „Gesehen“. Darunter bzw. im Querformat rechts daneben: Kursinhalt (Kapitel und Videos, aktuelles hervorgehoben, Tap wechselt das Video). Nicht abspielbares oder unbekanntes Video → Hinweis bzw. 404-Seite.
- **REQ-12** Videowechsel (Weiter, Kursinhalt, Autoplay) tauscht die Quelle im selben `<video>`-Element und aktualisiert die URL (`history.replaceState`/Router), damit iOS das Abspielen ohne neue Geste erlaubt und AirPlay bestehen bleibt.

**Wiedergabe-Zustand**
- **REQ-13** Tempo 0,75/1/1,25/1,5/1,75/2× global in `setting`; gilt sofort, nach jedem Quellwechsel (`playbackRate` und `defaultPlaybackRate` nach `loadedmetadata` setzen) und nach Neuladen.
- **REQ-14** Position wird gespeichert: alle 5 s während der Wiedergabe, bei Pause, nach Spulen, bei `pagehide` (`sendBeacon`) und vor Quellwechsel. Beim Öffnen setzt der Player an der gespeicherten Position fort, außer sie liegt in den letzten 5 s oder das Video ist gesehen → ab 0.
- **REQ-15** Ab 90 % der Dauer wird ein Video automatisch gesehen (bleibt gesehen, auch beim Zurückspulen). Schalter „Gesehen“ im Player und auf der Kursseite (Badge/Icon-Button je Zeile) setzt manuell; „ungesehen“ setzt die Position auf 0.
- **REQ-16** Autoplay: Am Videoende erscheint über dem Video ein Hinweis „Nächstes Video in 5 s: <Titel>“ mit „Abbrechen“ und „Jetzt abspielen“; nach 5 s startet das nächste abspielbare Video im Kurs (über Kapitelgrenzen, nicht abspielbare übersprungen). Letztes Video → „Kurs abgeschlossen“ mit Link zur Kursseite, kein Autoplay.

**Betrieb**
- **REQ-17** Compose-Stack `videoportal` mit `app` (Next standalone, ffmpeg, `USER node`, Healthcheck `/api/health`, `TZ=Europe/Berlin`) und `web` (nginx, Port `${HOST_PORT:-8098}` → 80). Bind-Mount `./kurse:/kurse:ro` in beiden (Host-Ordner wird von einem `init`-Dienst angelegt, falls er fehlt), Volume `data` → `/data` in `app`, `/data/cache` read-only in `web`. `./kurse` und `./data` gitignored.
- **REQ-18** Prod unter `http://192.168.178.222:8098` (Prod-Checkout `~/videoportal`), Deploy über swdhomelab/deploy nach Push auf `main`.
- **REQ-19** Oberfläche deutsch, helles Theme, Touch-Ziele ≥ 44 px, kein seitliches Scrollen, hoch und quer bedienbar.

## 6. UI
- **Design:** keins (bewusst übersprungen). Schlicht, typisch für Lernportale.
- **Stil:** shadcn-Theme „neutral“ hell, Akzent `blue-600`; Systemschrift (`font-sans`, SF auf dem iPad); Inhaltsbreite max. 1200 px, Ränder 16/24 px; Radius `rounded-lg`; Vorschaubilder 16:9 `object-cover`; Karten mit Schatten `shadow-sm`.
- **Komponenten (shadcn):** Button (alle Buttons inkl. ±10 s, Weiter, Neu einlesen, Fortsetzen), Card (Kurskarten, Weiterschauen), Progress (alle Fortschrittsbalken), Select (Tempo), Switch (Gesehen im Player), Toggle (Gesehen je Zeile auf der Kursseite), Badge („ohne Nummer“, „nicht abspielbar“), Alert (leerer Ordner, Scan-Fehler, Kurs abgeschlossen, Autoplay-Hinweis), Breadcrumb (Navigation), Separator, Skeleton (Bild lädt), Sonner (Fehlermeldung bei fehlgeschlagenem Speichern). Icons: `lucide-react`. Eigenes nur: `<video>`.
- **Ansichten:**
  - **Start** – Kopfzeile (Titel links, Status + „Neu einlesen“ rechts); „Weiterschauen“ als Reihe von Karten (quer 3, hoch 2 + Umbruch); Kursraster (quer 3 Spalten, hoch 2). Zustände: leer (Alert REQ-07), Scan läuft, Scan-Fehler.
  - **Kurs** – Breadcrumb, Kopf mit Kursbild klein, Titel, Progress, „Fortsetzen“; Kapitel als Abschnitte mit Überschrift „01 Einstieg · 2/5“ und Video-Zeilen (Bild 120 px, Text, Dauer, Status, Toggle rechts). Zustand: Kurs nicht gefunden → 404.
  - **Player** – Breadcrumb; hoch: Video volle Breite, Leiste, Kursinhalt darunter; quer: Video + Leiste links (~2/3), Kursinhalt rechts scrollbar. Overlay für Autoplay/Kurs abgeschlossen über dem Video.

## 7. Builder-Entscheidungen
| Thema | Entscheidung | Grund |
|---|---|---|
| Videoauslieferung | nginx statt Next-Route-Handler | Spike: Next 16.5 streicht `Content-Length` (chunked); iOS-Safari/AirPlay erwarten saubere 206-Antworten. nginx liefert Range/416/Content-Length zuverlässig |
| SQLite | `node:sqlite` statt better-sqlite3 13.2 | Spike: läuft in Node 26 ohne Flag/Warnung, Standalone-Build ohne Zusatzkopie, keine native Abhängigkeit; Status „Release Candidate“ akzeptiert |
| Faststart-Erkennung | Top-Level-Atome in Node lesen | Spike: robust, schnell, ohne ffmpeg |
| Faststart nötig? | Remux trotzdem | Spike: ohne Faststart spielt WebKit, braucht aber Extra-Sprung ans Dateiende und Neustart |
| ID | SHA-1-Präfix des Pfads | stabil über Scans, kein Mapping nötig |
| Ohne Nummer | sichtbar am Ende mit Badge | Plan: nicht still verwerfen |
| Kompatible Formate | REQ-03 | Safari auf iPad: H.264 8 bit/HEVC, AAC/MP3/ALAC; AC-3/E-AC-3 bewusst nicht (uneinheitlich), Hinweis statt Wiedergabefehler |
| Port | Prod 8098, Dev 3240, E2E frei ermittelt | 8098 frei, nächster nach 8097 |
| Kursordner Host | `./kurse` im Checkout (`~/videoportal/kurse`) | Nutzerwunsch: Ordner im Container, später befüllen |
| Scan-Status | im Prozessspeicher, Abfrage alle 2 s | ein Prozess, keine Persistenz nötig |
| Autoplay | Quelltausch im selben Element | iOS verlangt sonst neue Geste; AirPlay bleibt verbunden (Annahme, nur am echten iPad prüfbar) |

## 8. Tests
**Seams:** `lib/catalog` (`syncCatalog(kurseDir, db)`), `lib/media` (`probe`, `hasFaststart`, `remux`, `thumbnail`), `lib/scan` (`startScan`, `getScanStatus`), Route-Handler `app/api/*` (als Funktionen mit `Request`), nginx (per HTTP im Compose-Stack), Seiten per E2E.
Ebenen: Unit (Namensparser, Sortierung, Kompatibilitätsregeln, Atom-Parser mit Byte-Puffern) · Integration (Vitest gegen temporäre DB `:memory:` bzw. Temp-Datei und Temp-Kursordner aus Fixtures, echtes ffmpeg; nginx per `curl`-artigem `fetch` gegen den E2E-Stack in `tests/integration/nginx.test.ts`, nur wenn `E2E_BASE_URL` gesetzt) · E2E (Playwright gegen Compose-Stack im Produktions-Build, Geräte `ipad-hoch`, `ipad-quer`).
**Testdaten:** `npm run fixtures` erzeugt `tests/fixtures/kurse` (idempotent, gitignored) mit ffmpeg: H.264 High/AAC, 640×360, `testsrc` + `sine`:
- `01 Grundlagen/01 Einstieg/01 Begrüßung.mp4` (10 s, faststart), `02 Überblick.mp4` (10 s), `02 Vertiefung/01 Lang.mp4` (90 s, ~4 Mbit/s, für Spulen), `02 Vertiefung/02 Ohne Faststart.mp4` (10 s, moov am Ende), `02 Vertiefung/03 Ton AC3.mp4` (AC-3 → nicht abspielbar), `02 Vertiefung/Bonus.mp4` (ohne Nummer)
- `02 Fortschritt/01 Kapitel/01..04 Teil N.mp4` (je 8 s), `03 Autoplay/01 A/01 Ende.mp4` (4 s), `03 Autoplay/02 B/01 Anfang.mp4` (4 s), `04 Format/01 X/01 Film.mkv`
- `02 Fortschritt`, `03 Autoplay` gehören je einem E2E-Spec; andere Specs ändern dort keinen Fortschritt.
**Isolation:** Ein Compose-Stack je Test-Gerät (`videoportal-e2e-<branch>-hoch|quer`), jeder mit eigenem Volume und eigenem Port, Fixtures read-only gemountet. Specs, die Fortschritt schreiben, laufen seriell (`test.describe.configure({mode:'serial'})`) und setzen am Anfang per `PUT /api/watched/<id> {watched:false}` ihre Videos zurück. Integrationstests nutzen je Test eigene Temp-Verzeichnisse und räumen in `afterEach` auf.
**E2E-Ablauf:** `scripts/e2e.sh` ermittelt freie Ports (`ss -ltn`, keine festen Ausweichports), exportiert `E2E_PORT_HOCH`, `E2E_PORT_QUER`, `PW_PORT`, ruft `npm run fixtures`, dann `playwright test --reporter=line --trace off "$@"`. `playwright.config.ts`: `webServer` = drei Einträge – `scripts/e2e-server.sh hoch|quer` (`docker compose -p … up` im Vordergrund, `url: http://localhost:$PORT/api/health`, `reuseExistingServer: true`, `gracefulShutdown: {signal:'SIGTERM', timeout: 20000}`, Skript räumt per Trap mit `down` ab) und `scripts/pw-browser.sh` (`docker run --rm --network host --init --ipc=host --name pw-videoportal-<branch> mcr.microsoft.com/playwright:v1.66.0-noble npx -y playwright@1.66.0 run-server --port $PW_PORT --host 0.0.0.0`). Build nur über `npm run e2e:build`, nicht im `webServer`. Videos im Test `muted` abspielen (Autoplay-Regeln im Test-Browser).

## 9. Aufgaben
| ID | Titel | Abhängig | Datei |
|---|---|---|---|
| T01 | Fundament: Projekt, DB-Schema, Compose (app+nginx), Test-Infrastruktur | – | [T01](0001-videoportal-kurse-streamen/T01.md) |
| T02 | Katalog einlesen: Namen, Kompatibilität, Faststart-Erkennung, DB-Abgleich | T01 | [T02](0001-videoportal-kurse-streamen/T02.md) |
| T03 | Scan-Job: Remux, Vorschaubilder, Start beim Boot, Scan-API | T02 | [T03](0001-videoportal-kurse-streamen/T03.md) |
| T04 | nginx-Auslieferung von Videos und Vorschaubildern | T01 | [T04](0001-videoportal-kurse-streamen/T04.md) |
| T05 | Startseite und Kursseite inkl. Scan-Button | T03, T04 | [T05](0001-videoportal-kurse-streamen/T05.md) |
| T06 | Player: Seite, Leiste (±10 s, Tempo, Weiter), Kursinhalt, Quelltausch | T05 | [T06](0001-videoportal-kurse-streamen/T06.md) |
| T07 | Fortschritt: Position, Gesehen, Weiterschauen, Fortsetzen | T06 | [T07](0001-videoportal-kurse-streamen/T07.md) |
| T08 | Autoplay mit Countdown | T07 | [T08](0001-videoportal-kurse-streamen/T08.md) |
| T09 | CI und Deploy (Homelab, Port 8098) | T01 | [T09](0001-videoportal-kurse-streamen/T09.md) |

## 10. Offene Punkte
- AirPlay, nativer Vollbild-Modus und Autoplay ohne Geste lassen sich nur am echten iPad prüfen → Teil der Abnahme durch den Nutzer.
