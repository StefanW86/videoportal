# 0001 – Videoportal: Videokurse aufs iPad und iPhone streamen

- **Status:** Accepted
- **Date:** 2026-12-12 (überarbeitet 2026-12-12: Cloudflare-Tunnel, Login, iPhone)
- **Design:** keins (bewusst übersprungen: schlichtes, typisches Videoportal-Layout mit shadcn/ui, nur helles Theme)

## Intent
Selbst gehostetes, schlankes Videoportal für eigene, mit FFmpeg erstellte Videokurse. Gestreamt wird ans iPad und iPhone (Safari), im Heimnetz und per Cloudflare-Tunnel von unterwegs, flüssig ohne Vorladen, mit AirPlay, Vollbild, Tempo und 10-s-Sprüngen. Nutzer ist Stefan allein, geschützt durch ein Passwort.

## User stories
1. Als Nutzer will ich alle Kurse mit Vorschaubild und Fortschritt sehen, damit ich weiß, wo ich stehe.
2. Als Nutzer will ich einen Kurs öffnen und seine Kapitel mit den Videos (Titel, Dauer, gesehen/Position) sehen, damit ich gezielt ein Video wähle.
3. Als Nutzer will ich auf der Startseite „Weiterschauen“ haben, damit ich mit einem Tipp dort weitermache, wo ich aufgehört habe.
4. Als Nutzer will ich ein Video sofort abspielen und beliebig spulen, ohne dass erst die ganze Datei lädt.
5. Als Nutzer will ich per AirPlay auf den Fernseher streamen und im Vollbild schauen.
6. Als Nutzer will ich das Tempo einstellen (0,75–2×) und es soll für alle Videos gemerkt werden.
7. Als Nutzer will ich in 10-s-Schritten vor und zurück springen.
8. Als Nutzer will ich, dass am Videoende nach einem abbrechbaren 5-s-Countdown das nächste Video des Kurses startet, auch über Kapitelgrenzen hinweg.
9. Als Nutzer will ich, dass ein Video ab 90 % als gesehen gilt und ich es manuell auf gesehen/ungesehen setzen kann.
10. Als Nutzer will ich neue Kurse in den Ordner kopieren und per „Neu einlesen“ (oder Neustart) übernehmen, mit sichtbarem Status der Verarbeitung.
11. Als Nutzer will ich erkennen, welche Videos Safari nicht abspielen kann und warum, damit ich sie selbst umwandle.
12. Als Nutzer will ich mich einmal mit einem Passwort anmelden und ein Jahr angemeldet bleiben, damit niemand sonst über das Internet Zugriff hat.

Randfälle:
- Leerer/nicht gemounteter Kursordner → Hinweis mit erwartetem Mount-Pfad und Namenskonvention.
- Kurs ohne gültige Videos oder Dateien ohne Nummernpräfix → Kurs erscheint mit Hinweis bzw. Datei wird mit Hinweis gelistet (Builder entscheidet Darstellung, nicht still verwerfen).
- Datei gelöscht/umbenannt → beim Scan entfernt; Fortschritt am alten Pfad entfällt.
- Scan läuft bereits → Button deaktiviert bzw. zweiter Scan wird nicht parallel gestartet.
- Video während Faststart-Remux → Original wird ausgeliefert, nach Abschluss die Cache-Kopie.
- Netzabbruch während Wiedergabe → Position bis dahin ist gespeichert.

## Goals
- Wiedergabe startet sofort, Spulen lädt nur den benötigten Teil (HTTP-Range).
- Einfache Pflege: Ordner kopieren, einlesen, fertig.
- Touch-freundliche Bedienung auf iPad und iPhone.
- Zugriff von unterwegs über `video.wendrich.online`, nur nach Login.

## Non-goals
- Mehrere Nutzer, Profile, Benutzernamen.
- Neukodierung (Transcoding) inkompatibler Videos.
- HLS/adaptive Bitraten.
- Upload oder Verwaltung von Dateien über die App.
- Automatischer Dateisystem-Watcher oder periodischer Scan.
- PWA, Desktop, Android.

## Anti-goals
- Kein Mediacenter-Klon (Jellyfin/Plex) mit Metadaten-Scraping.
- Der Kursordner wird nie verändert (read-only Mount).
- Keine Wiedergabe, die das komplette Video vorab lädt.
- Keine ungeschützt aus dem Internet erreichbaren Videos oder Aktionen.

## Platforms
- **iPad, Safari** (aktuelles iPadOS), Hoch- und Querformat.
- **iPhone, Safari** (aktuelles iOS), Hochformat (Querformat nur über nativen Vollbild-Player).
- Nur dafür wird gestaltet und getestet.
- Zugriff im LAN per `http://<server>:8098` und per Cloudflare-Tunnel unter `https://video.wendrich.online`.

## Technology
- **Frontend/Backend:** Next.js 16 (App Router), TypeScript, SQLite.
- **UI:** Tailwind CSS + shadcn/ui; alle Bedienelemente aus shadcn/ui.
- **Medien:** ffmpeg/ffprobe im Container (Analyse, Faststart-Remux, Vorschaubilder).
- **API (Route-Handler / Server-Actions):**
  - `GET /media/<videoId>` – Videoauslieferung mit Range/206, `Accept-Ranges`, korrektem `Content-Type`; liefert Cache-Kopie, falls vorhanden.
  - `GET /thumbs/<videoId>` – Vorschaubild.
  - `POST /api/scan` – Scan starten; `GET /api/scan` – Status/Fortschritt.
  - `PUT /api/progress/<videoId>` – Position speichern (gedrosselt, z. B. alle paar Sekunden, bei Pause und `pagehide`).
  - `PUT /api/watched/<videoId>` – gesehen setzen/zurücksetzen.
  - `PUT /api/settings` – globales Tempo.
- **Seiten:** Kursübersicht (mit „Weiterschauen“) → Kurs (Kapitel + Videos) → Player.

## Constraints
- Kursordner `/kurse` im Container (read-only), auf dem Host `./kurse` im Checkout (gitignored, wird angelegt); Cache (Remux, Thumbnails) und SQLite in eigenem Volume.
- Struktur: `NN Kurs/NN Kapitel/NN Titel.mp4`. Nummernpräfix = Reihenfolge, Rest = Anzeigetitel.
- Vorhandene Beispiel-Videos (H.264 High/AAC LC, 1080p, ~3,8 Mbit/s) haben den `moov`-Atom am Ende → Faststart-Remux ist praktisch relevant.
- Betrieb nach Homelab-Muster (Skill `stefan-homelab:deploy-neue-app`): Dev `~/dev/videoportal`, Prod `~/videoportal` (Ordner existiert bereits), Deploy über swdhomelab/deploy, Docker Compose mit cloudflared. Repo `StefanW86/videoportal` öffentlich.
- Tunnel-Token liefert der Nutzer (Datei `cloudflare` in `~/videoportal`), kommt als `TUNNEL_TOKEN` in die Prod-`.env`.

## Approaches considered
- **Jellyfin** – fertig mit Streaming/AirPlay, aber kein Kurs→Kapitel→Video-Fluss und kein Kursfortschritt. Verworfen.
- **Go + htmx + SQLite** – ausgereiftes Range-Handling in der Stdlib, sehr schlank. Vom Nutzer zugunsten des vertrauten Next.js verworfen.
- **SvelteKit + SQLite** – schlanker als Next, aber ebenso eigenes Range-Handling. Verworfen.
- **Next.js 16 + SQLite** – vertrauter Stack; Range-Auslieferung wird im Route-Handler selbst gebaut. Gewählt.
- **HLS vorab erzeugen** – mehr Speicher/Rechenzeit, im LAN unnötig. Verworfen zugunsten MP4 direkt.
- **Komplett eigene Player-Controls** – AirPlay/Vollbild müssten per WebKit-API nachgebaut werden. Verworfen.

## Decisions
1. **Eigene App statt Jellyfin** – Kursstruktur und Fortschritt sind der Kern.
2. **MP4 direkt per HTTP-Range + Faststart-Check** – Scan prüft Codec/Container/Faststart; fehlender Faststart wird verlustfrei (`ffmpeg -c copy -movflags +faststart`) in den Cache umgepackt; bis dahin wird das Original geliefert.
3. **Inkompatible Dateien anzeigen + Hinweis** (z. B. MKV, AC3-Ton) – ausgegraut mit konkretem Grund, keine Neukodierung. Kompatibel: MP4/M4V/MOV mit H.264 oder HEVC und AAC (genaue Liste: Builder anhand Safari-Unterstützung).
4. **Pfad = Identität** – Fortschritt hängt am relativen Pfad; Umbenennen = neues Video, alter Fortschritt wird verworfen (Szenario „02 Alt.mp4 → 02 Neu.mp4“).
5. **Scan beim Containerstart + Button „Neu einlesen“** – Verarbeitung im Hintergrund mit Statusanzeige; kein Watcher (Dateien könnten noch kopiert werden).
6. **Ein Nutzer, Login nur mit Passwort** – ein gemeinsamer Fortschritt; Session 365 Tage; Sperre nach 5 Fehlversuchen für 15 min; gilt im LAN und über den Tunnel. Ursprünglich „kein Login, nur LAN“, geändert, weil der Tunnel das Portal öffentlich macht.
7. **iPad und iPhone, Safari**, keine PWA. iPhone nachträglich ergänzt (Videos sollen auch dort laufen).
8. **Player: native Controls + eigene Leiste** – native `<video controls>` für AirPlay, Vollbild, Schieber; darunter große Buttons −10 s, +10 s, Tempo (0,75/1/1,25/1,5/1,75/2×), Weiter.
9. **Tempo global gemerkt**, auch beim Autoplay und neuen Videos.
10. **Autoplay kursweit** über Kapitelgrenzen, mit 5-s-Countdown, abbrechbar; endet am letzten Video des Kurses.
11. **Gesehen ab 90 %**, manuell umschaltbar; Fortschritt je Kapitel/Kurs; „Weiterschauen“ auf der Startseite; Öffnen eines Videos setzt an gespeicherter Position fort.
12. **Vorschaubilder** je Video per ffmpeg beim Scan; Kursbild = Bild des ersten Videos.
13. **Next.js 16 + SQLite, Tailwind + shadcn/ui** – auf Wunsch des Nutzers (vertraut), trotz Empfehlung Go + htmx.
14. **Homelab-Deploy mit Cloudflare-Tunnel** unter `video.wendrich.online` (Public Hostname → `http://web:80`). Ursprünglich ohne Tunnel, vom Nutzer geändert.
15. **Signierte, ablaufende Medien-Links** für Videos und Vorschaubilder statt Cookie-Prüfung, weil AirPlay-Empfänger (Apple TV) keine Cookies mitsenden.

## Glossary
- **Kurs** – oberster Ordner `NN Name` im Kursordner.
- **Kapitel** – Unterordner `NN Name` eines Kurses.
- **Video** – Datei `NN Titel.<ext>` in einem Kapitel.
- **Kursordner** – read-only gemounteter Wurzelordner aller Kurse.
- **Scan / Neu einlesen** – Abgleich Kursordner ↔ Datenbank inkl. Analyse, Remux, Vorschaubilder.
- **Faststart** – MP4 mit `moov`-Atom am Dateianfang; Wiedergabe startet ohne Zugriff aufs Dateiende.
- **Cache** – Volume mit Remux-Kopien und Vorschaubildern.
- **Position** – gespeicherte Abspielstelle eines Videos.
- **Gesehen** – Video ≥ 90 % abgespielt oder manuell markiert.

## Left to the builder
- Port (gewählt: 8098); Kursordner auf dem Host `~/videoportal/kurse`.
- Darstellung von Dateien/Ordnern ohne Nummernpräfix (sichtbar mit Hinweis, nicht still verwerfen).
- Genaue Liste kompatibler Codecs/Container.
