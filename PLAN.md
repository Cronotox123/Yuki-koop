# Sternkristall-Helden – Plan & Stand

Koop-Abenteuer im Browser für zwei Spieler an zwei PCs (übers Internet). Kindgerecht (7 Jahre),
Action/Abenteuer, **keine Sprachausgabe** – alle Hinweise über Bilder, Denkblasen, Symbole und Zielpfeile.

**Spielen:** https://cronotox123.github.io/Yuki-koop/
1. Michi: „Spiel starten“ → Held wählen → 4-stelliger Raum-Code erscheint (bleibt nach Neuladen gleich).
2. Yuki: Link mit `?raum=CODE` öffnen (oder „Mitspielen“ + Code eintippen) → Held wählen → los.
3. Steuerung: Laufen WASD/Pfeile · Angreifen Leertaste · Team-Kraft E · Pause Esc. Gamepad geht auch.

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

## Stand nach Session 1
- [x] 4 Helden: Ritter (Schwert), Ninja (schnell), Robo (Laser), Dino (Feuer)
- [x] Welt 1 „Zauberwald“: Sternkristalle, Büsche, Käfige mit Tierbabys, Speicher-Fahnen, Team-Schalter + Tor, Portal
- [x] Boss „Schleim-König“ (springt, ruft Mini-Schleime, wird wütend)
- [x] Koop: Retten per Blase, Team-Kraft (beide E = Team-Blitz), gemeinsame Kristalle, Zielpfeil, Freund-Pfeil
- [x] Online-Verbindung getestet (lokal + echtes Internet auf Michis PC)

## Plan Session 2 (0:10–1:00)
- Welt 2 „Feuerberg“: Lava-Kacheln (tun weh), Feuerspucker-Gegner, Team-Felsblock (nur zu zweit schiebbar), Boss
- Weltkarte / Levelauswahl mit Fortschritt (localStorage beim Gastgeber)
- Feinschliff Schwierigkeit (Gegnerschaden, Boss-Leben) nach Gefühl

## Plan Session 3
- Welt 3 „Eiswelt“ (rutschiger Boden, Schneemann-Gegner, Eiskristall-Boss)
- Kristall-Laden: Hüte/Umhänge/Farben für die Helden (Belohnung für gesammelte Kristalle)
- Gamepad-Feinschliff, Bildschirm-Tastenhilfe beim ersten Start (nur Bilder)

## Plan Session 4
- Welt 4 „Weltraum-Burg“ + Endboss, Abspann mit beiden Helden
- Großer Durchspieltest übers Internet (Michi + Yuki), Ruckler/Verbindung prüfen
- Optional: eigener TURN-Server-Eintrag, falls die Verbindung bei Yuki scheitert
