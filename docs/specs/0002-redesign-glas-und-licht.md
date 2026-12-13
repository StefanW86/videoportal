# 0002 – Spec: Redesign „Glas & Licht“

- **Status:** In Progress · **Datum:** 2026-12-13
- **Quelle:** Interview vom 2026-12-13 · **Fortschritt:** [tasks.json](0002-redesign-glas-und-licht.tasks.json)
- **Größe:** klein (5 Aufgaben; nur UI und Lese-Abfragen, ~500 Zeilen, keine externe Integration) → eine Session
- **Umsetzung:** Skill `stefan:implement` (TDD, Reviews, Abschluss), Branch `feature/0002-redesign-glas-und-licht`
- **Vorab vom Nutzer:** keine

## 1. Umfang
Neues helles, iOS-nahes Aussehen für alle Ansichten (Milchglas-Flächen über weichen Farbverläufen, ein Indigo-Akzent, System-Schrift) plus die im Design gezeigten Zusatzangaben: Begrüßung bzw. Datum, Hero „Weiterschauen“ mit „Fortsetzen bei“ und „zuletzt gesehen“, Kurskennzeichen „Neu“/„Abgeschlossen“, Fortschrittsring, Kurs-Kopfkarte mit Umfang und Gesamtdauer, „Video x von y“ am Player.
**Nicht im Umfang:** Dunkelmodus, neue Funktionen über die genannten Angaben hinaus, Schema-Änderungen, Desktop/Android, Webfonts.
**Bewusst akzeptierte Risiken:** keine neuen.

## 2. Stack, Plattformen, Struktur
- Unverändert (siehe `CLAUDE.md`, Spec 0001): Next.js 16.5, Tailwind CSS 4.3, shadcn/ui, `node:sqlite`.
- **Plattformen:** iPad Safari hoch/quer, iPhone Safari hoch · **Test-Geräte:** Playwright-Projekte `ipad-hoch`, `ipad-quer`, `iphone` (WebKit, Touch).
- Befehle: siehe Tabelle in `CLAUDE.md` (`npm test`, `npm run e2e:build`, `npm run e2e -- --project=<gerät> <datei>`, `npm run check`).

## 3. Datenmodell
Keine Schema-Änderung. Abfragen in `lib/catalog/queries.ts`:
- `VideoItem` + `updatedAt: number | null` (aus `progress.updated_at`, Unix-Sekunden).
- `CourseSummary` + `started: boolean` (mindestens ein abspielbares Video mit `position > 0` oder `watched = 1`).

## 5. Anforderungen
- **REQ-01** Theme: Seitenhintergrund `#F2F4F9` mit drei fest stehenden, unscharfen Farbflächen (Indigo `#B9B8FF` oben links, Himmelblau `#A9DBFF` rechts, Flieder `#E3D3FF` unten), die beim Scrollen stehen bleiben. Flächen „Glas“: Weiß 70 %, Hintergrund-Unschärfe, heller 1-px-Rand, weicher Schatten; Popover/Menüs/Auswahl „Glas stark“ (Weiß 85 %). Akzent (shadcn `primary`, `ring`) Indigo `#5856D6`, „gesehen“ Grün `#34C759`, Text `#0E1525`, Nebentext `#6B7385`. Schrift: System-Schrift (`-apple-system, BlinkMacSystemFont, system-ui, sans-serif`). Radien: Karten 24–28 px, Listen 16 px, Buttons rund (pill). Kein `bg-blue-600` mehr; Hauptaktionen nutzen `primary`.
- **REQ-02** Kopfleiste auf allen Seiten außer Login: Glasleiste (pill, iPad 64 px hoch, Abstand 32 px zum Rand). Startseite: Logo-Kachel (Indigo, Play-Symbol) + „Videoportal“; Kurs- und Videoseite: die bestehende Breadcrumb an dieser Stelle. Rechts auf dem iPad „Neu einlesen“ und „Abmelden“, auf dem iPhone die Menü-Taste (44 px). Einlesestatus als Pill in der Leiste (Text wie bisher „Einlesen … 1/3“ bzw. „Zuletzt eingelesen …“), Fehler als Alert darunter.
- **REQ-03** iPhone-Startseite: über dem großen Titel „Videoportal“ (`h1`, 34 px fett) das Datum, z. B. „Sonntag, 13. Dezember“ (Europe/Berlin). iPad-Startseite: großer Titel mit Begrüßung nach Uhrzeit in Europe/Berlin – 5:00–10:59 „Guten Morgen“, 11:00–17:59 „Guten Tag“, sonst „Guten Abend“; `h1` „Videoportal“ steht dort in der Kopfleiste.
- **REQ-04** Weiterschauen (Region „Weiterschauen“, bis 3 Videos wie bisher): das erste als Hero-Karte – Vorschaubild 16:9 mit runder Play-Fläche, Fortschrittsbalken und „Position / Dauer“ im Bild; daneben (iPad) bzw. darunter (iPhone) „Weiterschauen“, Videotitel, „Kurs · Kapitel“, auf dem iPad zusätzlich Button-Optik „Fortsetzen bei 8:12“ und zuletzt gesehen. Weitere als kompakte Glaskarten (Bild 112 px, Titel, Kurs, „noch 6:28 · Gestern“); iPad nebeneinander, iPhone als waagerecht wischbare Reihe ohne seitliches Scrollen der Seite. Jede Karte ist als Ganzes ein Link.
- **REQ-05** „Zuletzt gesehen“ aus `updatedAt`, Kalendertage in Europe/Berlin: 0 „Heute“, 1 „Gestern“, 2–6 „Vor N Tagen“, 7–13 „Letzte Woche“, sonst Datum „3.11.“ (im laufenden Jahr) bzw. „3.11.2025“.
- **REQ-06** Kurskarten: Glaskarte mit Vorschaubild 16:9 (Radius 18 px), Titel (max. 2 Zeilen), „17 von 24 gesehen“, rechts Fortschrittsring 42 px (Prozent, `role="progressbar"` mit Wert); vollständig gesehen: grüner Ring mit Haken und Kennzeichen „Abgeschlossen“ oben links im Bild; nicht begonnen (`!started`): Kennzeichen „Neu“. Spalten wie bisher (1 / 2 / 3). Überschrift „Kurse“ mit „6 Kurse · 156 Videos“ rechts.
- **REQ-07** Ohne Vorschaubild: Verlauf Indigo→Himmelblau mit Play-Symbol statt grauer Fläche (Thumb überall).
- **REQ-08** Leerzustand Startseite: Glaskarte mit Ordner-Symbol, „Noch keine Kurse“, bisheriger Hinweistext (Pfade, Aufbau) und Button „Neu einlesen“.
- **REQ-09** Kursseite: Kopfkarte (Glas) mit Bild, Kurstitel (`h2`), „N Kapitel · N Videos · 4 Std 52 Min“ (Summe der Dauer abspielbarer Videos; unter 1 Std „52 Min“), Fortschrittsbalken + „17 von 24“, Button „Fortsetzen mit 4.3“ (Nummer bzw. Titel des Ziels aus `resumeTarget`) bzw. „Von vorn“ – Name enthält weiter „Fortsetzen“. iPhone: Bild oben, Button volle Breite.
- **REQ-10** Kapitel als gruppierte Glasliste (Trennlinien zwischen Zeilen); Kopf `h3` mit Kapiteltitel und rechts „3/6 gesehen“ (Zähler-Format `x/y` wie bisher). Zeile: Vorschaubild mit Positionsbalken im Bild, Nummer gedämpft + Titel, Dauer bzw. „noch …“ in Indigo; Kennzeichen „ohne Nummer“; nicht abspielbar: rotes Kennzeichen „Nicht abspielbar“ + Grund (iPhone nur Kennzeichen), Bild graustufig. „Gesehen“-Schalter rechts als runder Kreis (leer) bzw. grüner Kreis mit Haken, Tippfläche 44 px, `aria-pressed` wie bisher. Aktuelles Video (Player-Liste): Indigo-Hintergrund, Titel Indigo, Play-Symbol im Bild.
- **REQ-11** Videoseite: Player 16:9, Radius 24 px (iPhone 18 px), tiefer Schatten; darunter „Kurs · Kapitel N“ in Indigo und Videotitel (Heading wie bisher). Steuerleiste als Glas-Pill: −10 s, +10 s, Tempo (shadcn Select, Liste als Glas stark, gewähltes Tempo Indigo mit Haken), Schalter „Gesehen“ (auch iPhone sichtbar beschriftet), rechts „Weiter“ in `primary`; iPhone: ±10 s und Weiter nur Symbol (Label sr-only wie bisher). Alle Ziele ≥ 44 px.
- **REQ-12** Kursinhalt unter dem Player: alle Kapitel als gruppierte Listen wie REQ-10 (kompakt); im Kopf des aktuellen Kapitels „Video 3 von 6“ (Position unter den Videos des Kapitels).
- **REQ-13** Autoplay-Overlay: über dem ganzen Video, dunkel + Unschärfe, mittig Countdown-Ring mit Sekundenzahl, darunter der bisherige Titel „Nächstes Video in N s: Titel“ (weiß), Buttons „Abbrechen“ (Glas dunkel) und „Jetzt abspielen“ (weiß); Kursende wie bisher „Kurs abgeschlossen“ mit „Zur Kursübersicht“ im selben Stil. Bleibt shadcn `Alert` (`data-slot="alert"`).
- **REQ-14** Login: Glas-stark-Karte mittig (max. 400 px), Logo-Kachel 64 px, „Videoportal“, „Mit Passwort anmelden“, Passwortfeld 48 px, Fehler als Alert, Button „Anmelden“ volle Breite, Hinweis „Du bleibst ein Jahr angemeldet.“
- **REQ-15** Nicht abspielbares Video (Videoseite) und 404-Seiten im neuen Stil (Glaskarte/Alert), Inhalte unverändert.
- **REQ-16** Verhalten unverändert: alle bestehenden Tests bleiben ohne inhaltliche Änderung grün (Texte, Rollen, `data-slot`, Spaltenzahl, Tippflächen, kein seitliches Scrollen).

## 6. UI
- **Design:** [`docs/design/0002-glas-und-licht.html`](../design/0002-glas-und-licht.html) (freigegeben 2026-12-13; im Browser öffnen, lädt Tailwind per CDN). Artboards je Gerät: Startseite, Startseite – Einlesen läuft, Kurs, Video, Video – Tempo-Auswahl offen, Video – Autoplay-Countdown, Login (iPad); iPhone zusätzlich „Leer – kein Kurs gefunden“, „Login – Fehler“. iPad quer: wie hoch, Kursraster 3-spaltig.
- **Abweichungen vom Mockup (bewusst):** Mockup-Bilder sind Platzhalter (echt: Vorschaubilder); Texte bleiben wie bisher, wo Tests sie prüfen („17 von 24 gesehen“, „Einlesen … 1/3“, Breadcrumb statt Zurück-Taste, „Fortsetzen mit 4.3“ statt „Weiter mit 4.3“); Kursinhalt am Player zeigt alle Kapitel.
- **Komponenten (shadcn):** Button (Glas = `variant="outline"` umgestylt, `primary`), Card, Badge (Neu/Abgeschlossen/ohne Nummer/Nicht abspielbar), Progress (Balken), Select (Tempo), Switch (Gesehen), DropdownMenu (iPhone-Menü), Breadcrumb, Alert, Input, Label, Skeleton (Laden im Glasstil). Eigen, da shadcn keine hat: `ProgressRing` (SVG) und der Countdown-Ring.

## 7. Builder-Entscheidungen
| Thema | Entscheidung | Grund |
|---|---|---|
| Schrift | Nur System-Schrift, kein Inter/Webfont | Zielplattformen sind nur Apple (SF vorhanden); kein Font-Download im Build |
| Glas | `@utility glass` / `glass-strong` in `app/globals.css`, Farben als shadcn-Tokens | Eine Stelle, shadcn-Komponenten folgen den Tokens |
| Hintergrund | Ein fixes, `pointer-events-none` Element im Root-Layout mit drei Blur-Kreisen | Bleibt beim Scrollen stehen, kein Repaint pro Seite |
| Texte | Getestete Texte/Rollen bleiben | REQ-16, keine Testumbauten |
| Zeit | Begrüßung, Datum, „zuletzt gesehen“ serverseitig mit `Intl` und `timeZone: 'Europe/Berlin'`, reine Funktionen in `lib/format.ts` mit `now` als Parameter | Testbar ohne Uhr-Mock, keine Hydration-Abweichung |

## 8. Tests
**Seams:** reine Formatfunktionen (`lib/format.ts`), Abfragen (`lib/catalog/queries.ts`), Seiten per E2E.
Unit: Begrüßung (Grenzen 4:59/5:00/10:59/11:00/17:59/18:00), Datum, „zuletzt gesehen“ (0/1/2/6/7/13/14 Tage, Jahreswechsel, Mitternacht Berlin vs. UTC), Gesamtdauer. Integration: `updatedAt`, `started`. E2E: neue Angaben je Ansicht + visueller Vergleich mit dem Artboard auf allen drei Geräten (Screenshots in Temp-Verzeichnis, nicht committen). Testdaten: Fixtures aus Spec 0001 (`npm run fixtures`), Fortschritt per API je Test wie in `tests/e2e/progress.spec.ts`; jede Datei setzt ihren Fortschritt selbst zurück.

## 9. Aufgaben

### T01 – Theme und Kopfleiste
**Ziel:** Neues Theme überall sichtbar, Kopfleiste als Glas-Pill.
- Anforderungen: REQ-01, REQ-02, REQ-07, REQ-16
- Dateien: `app/globals.css`, `app/layout.tsx`, `components/Header.tsx`, `components/ScanStatus.tsx`, `components/Thumb.tsx`, `components/player/VideoBreadcrumb.tsx`, `app/kurs/[kursId]/page.tsx` (nur Breadcrumb in Leiste), `components/ui/*` nur falls Tokens nicht reichen
- [ ] E2E (alle Geräte): Startseite – Kopfleiste hat Glas-Hintergrund (`backdrop-filter` ≠ none), Body-Hintergrund `#F2F4F9`, Akzent-Button in `rgb(88, 86, 214)`; Kurs- und Videoseite zeigen die Breadcrumb in der Leiste; iPhone: Menü-Taste ≥ 44 px, „Neu einlesen“ per Tap startet Einlesen, Pill zeigt Status.
- [ ] E2E: Video ohne Vorschaubild zeigt Verlauf statt grauer Fläche.
- [ ] Gesamte bestehende E2E-Suite grün (gemeinsames Layout).
- [ ] Visuell je Gerät: Kopfleiste und Hintergrund entsprechen Artboard „Startseite“.

### T02 – Startseite
**Ziel:** Hero, Begrüßung/Datum, Kurskarten mit Ring und Kennzeichen, Leerzustand. Abhängig: T01.
- Anforderungen: REQ-03, REQ-04, REQ-05, REQ-06, REQ-08
- Dateien: `lib/format.ts`, `lib/catalog/queries.ts`, `app/page.tsx`, `components/ContinueWatching.tsx`, `components/CourseCard.tsx`, `components/CourseGrid.tsx`, neu `components/ProgressRing.tsx`, Tests `tests/unit/format.test.ts`, `tests/integration/queries.test.ts`, `tests/e2e/browse.spec.ts`
- [ ] Unit: `greeting(now)`, `formatDayDate(now)` („Sonntag, 13. Dezember“), `formatLastSeen(updatedAt, now)` nach REQ-05 inkl. Grenzen.
- [ ] Integration: `continueWatching` liefert `updatedAt`; `listCourses` liefert `started` (kein Fortschritt → false; nur `watched` → true; nur nicht abspielbares Video mit Position → false).
- [ ] E2E (alle Geräte): mit zwei begonnenen Videos – Hero zeigt Titel des zuletzt gespielten, „Heute“ und (iPad) „Fortsetzen bei …“; Tap auf den Text neben dem Bild öffnet das Video. Kurskarten: Ring mit `aria-valuenow`, „Neu“ an nicht begonnenem, „Abgeschlossen“ an vollständig gesehenem Kurs; iPhone: Datum über „Videoportal“, Reihe weiterer Karten wischbar, Seite ohne seitliches Scrollen; iPad: Begrüßung sichtbar.
- [ ] Integration (`tests/integration/pages.test.ts`): leerer Kursordner → „Noch keine Kurse“ mit Button „Neu einlesen“.
- [ ] Visuell je Gerät: Artboards „Startseite“, „Startseite – Einlesen läuft“, iPhone „Leer“.

### T03 – Kursseite und Videozeilen
**Ziel:** Kopfkarte und gruppierte Kapitellisten. Abhängig: T01.
- Anforderungen: REQ-09, REQ-10
- Dateien: `lib/format.ts` (`formatTotalDuration`), `app/kurs/[kursId]/page.tsx`, `components/VideoRow.tsx`, `components/WatchedToggle.tsx`, Tests `tests/unit/format.test.ts`, `tests/e2e/browse.spec.ts`
- [ ] Unit: `formatTotalDuration` – 0 s „0 Min“, 3120 s „52 Min“, 17520 s „4 Std 52 Min“, 3600 s „1 Std“.
- [ ] E2E (ipad-hoch): Kopfkarte zeigt „2 Kapitel · N Videos · …“ für Fixture „Grundlagen“; Button „Fortsetzen mit …“ öffnet das begonnene Video; Kapitelkopf „x/y gesehen“; nicht abspielbare Zeile mit Kennzeichen und Grund, Tap ohne Navigation.
- [ ] E2E (iphone): Gesehen-Kreis per Tap am Rand der 44-px-Fläche schaltet um (grüner Haken), Zähler im Kapitelkopf ändert sich, keine Navigation.
- [ ] Visuell je Gerät: Artboard „Kurs“.

### T04 – Videoseite
**Ziel:** Player-Rahmen, Steuerleiste, Kursinhalt, Autoplay-Overlay. Abhängig: T03 (VideoRow).
- Anforderungen: REQ-11, REQ-12, REQ-13, REQ-15
- Dateien: `components/player/Player.tsx`, `components/player/PlayerBar.tsx`, `components/player/CourseOutline.tsx`, `components/player/AutoplayOverlay.tsx`, `app/video/[videoId]/page.tsx`, `app/video/[videoId]/not-found.tsx`, `app/kurs/[kursId]/not-found.tsx`, Tests `tests/e2e/player.spec.ts`, `tests/e2e/autoplay.spec.ts`
- [ ] E2E (alle Geräte): „Kurs · Kapitel N“ über dem Titel; Kopf des aktuellen Kapitels „Video x von y“, nach „Weiter“ aktualisiert; Tempo-Auswahl per Tap öffnen, „1,5×“ wählen, Liste zeigt Haken am gewählten Wert.
- [ ] E2E (ipad-hoch): Overlay am Videoende deckt das ganze Video ab (Box = Video-Box), Ring zeigt die Sekundenzahl, „Abbrechen“ per Tap stoppt.
- [ ] Visuell je Gerät: Artboards „Video“, „Video – Tempo-Auswahl offen“, „Video – Autoplay-Countdown“.

### T05 – Login
**Ziel:** Login im neuen Stil. Abhängig: T01.
- Anforderungen: REQ-14
- Dateien: `app/login/page.tsx`, `app/login/LoginForm.tsx`, Test `tests/e2e/login.spec.ts`
- [ ] E2E (alle Geräte): Karte mittig, Passwortfeld ≥ 44 px hoch, falsches Passwort → Alert „Passwort falsch“, Hinweis „Du bleibst ein Jahr angemeldet.“ sichtbar.
- [ ] Visuell je Gerät: Artboard „Login“ bzw. „Login – Fehler“.

## 10. Offene Punkte
keine
