# Dino-Robo-Rangers – Plan & Stand

Koop-Abenteuer im Browser für zwei Spieler an zwei PCs (übers Internet). Kindgerecht (7 Jahre), Dinos + Roboter,
Action/Abenteuer, **keine Sprachausgabe** – alle Hinweise über Bilder, Denkblasen, Symbole und Zielpfeile.
Story: Die bösen Roboter des Robo-Kaisers haben Dino-Babys eingesperrt und die Sternkristalle geklaut.

**Spielen:** https://cronotox123.github.io/Yuki-koop/
1. Michi: „Spiel starten“ → Held wählen → 4-stelliger Raum-Code erscheint (bleibt nach Neuladen gleich).
2. Yuki: Link mit `?raum=CODE` öffnen (oder „Mitspielen“ + Code eintippen) → Held wählen → los.
3. Steuerung: Laufen WASD/Pfeile · Angreifen Leertaste · Team-Kraft E · Pause Esc. Gamepad geht auch.
4. Gastgeber kann im Warteraum ein freigeschaltetes Level wählen (Fortschritt wird gespeichert).

## Technik
- Reines HTML/JS ohne Build. Alles (Figuren, Musik, Effekte) wird per Code erzeugt, keine fremden Assets.
- Verbindung: PeerJS 1.5.5 (WebRTC-Datenkanal), kostenloser PeerJS-Vermittler + STUN/TURN.
  Michis Browser ist Gastgeber und rechnet die Welt (20 Snapshots/s), Yukis Browser steuert die eigene Figur selbst
  und schickt Position + Angriffe (30/s). Wiederverbinden, fester Raum-Code, Lebenszeichen, Hintergrund-Takt per Worker.
- Deploy: `git push origin main && git push origin main:gh-pages` (Pages läuft vom Branch gh-pages).
- Tests: `?test=local` (zwei Spieler an einem PC: WASD+Leertaste+E / Pfeile+Enter+Shift-rechts), `?level=n`.
  Netz lokal testen: eigener PeerServer + `?peerhost=127.0.0.1:9000`.

## Dateien
- `js/levels.js` Level als Zeichenkarten (Legende oben in der Datei)
- `js/game.js` Simulation, Darstellung, Snapshot-Sync
- `js/art.js` alle Zeichnungen (Helden, Gegner, Kacheln, Denkblasen)
- `js/net.js` Verbindung · `js/main.js` Menüs + Spielschleife · `js/audio.js` Musik/Effekte · `js/input.js` Tastatur/Gamepad

## Stand nach Session 1 (15.12., bis 0:50 Uhr)
- 4 Helden: T-Rex (Biss), Feuer-Dino (Feuer), Laser-Robo (Laser), Schwert-Bot (Energie-Schwert)
- 8 Hüte als Belohnung (Kristalle werden pro PC über alle Spiele gesammelt)
- 4 Welten mit je einem Erkundungs-Level und einem Boss:
  1. Urzeit-Dschungel (Team-Schalter + Tor, Käfige mit Dino-Babys) → Boss Robo-König (springt, ruft Schrott-Bots)
  2. Feuerberg (Lava, Feuer-Düsen, Kanonen, Team-Felsblock) → Boss Robo-Rex (Feuerkugel-Ringe)
  3. Eis-Gletscher (Rutsch-Eis, Halte-Schalter + Energie-Tür, Schneeball-Kanonen) → Boss Mammut-Bot (rammt, ist dann benommen)
  4. Robo-Festung (Förderbänder + alles von vorher) → Endboss Robo-Kaiser (3 Phasen), Sieg-Bildschirm
- Koop: Retten per Blase, Team-Kraft (beide E = Team-Blitz), gemeinsame Kristalle, Zielpfeil, Freund-Pfeil, Denkblasen
- Gegner: Schrott-Bot, Drohne, Panzer-Bot (rammt), Kanonen-Turm
- Musik je Welt (Schlagzeug, Bass, Melodie), Effekte, keine Sprache
- Getestet: alle 8 Level per Bot durchgespielt, 2 Prüfrunden (Menüs, Online-Sync, Neuladen, Wiederverbinden),
  60-Sekunden-Test übers echte Internet auf Michis PC (stabil, keine Fehler)

## Offen / Risiken
- Echter Test mit Yuki an ihrem PC steht aus (anderes Netz, andere Router). Falls die Verbindung scheitert:
  eigenen TURN-Server-Eintrag ergänzen (z. B. kostenloses Kontingent eines TURN-Anbieters).
- Schwierigkeit nach dem ersten echten Spiel anpassen (Boss-Leben, Gegnerzahl).

## Plan Session 2+
- Echtes Probespiel Michi + Yuki auswerten: zu schwer/leicht, Verständnis der Bilder-Hinweise
- Je Welt ein zweites Erkundungs-Level (mehr Abwechslung, z. B. Dino-Reiten, Fahrstuhl-Rätsel)
- Hinweis-Linien vom Halte-Schalter zur Tür, Schneespuren auf Eis, Phasen-Effekt beim Endboss
- Abspann mit allen geretteten Dino-Babys, Statistik (Kristalle, Babys)
- Gamepad-Feinschliff, evtl. Touch-Steuerung für Tablet
