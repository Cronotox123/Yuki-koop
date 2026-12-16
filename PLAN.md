# Dino-Robo-Rangers – Plan & Stand

Koop-Abenteuer im Browser für zwei Spieler an zwei PCs (übers Internet). Kindgerecht (7 Jahre), Dinos + Roboter,
Action/Abenteuer, **keine Sprachausgabe** – alle Hinweise über Bilder, Denkblasen, Symbole und Zielpfeile.
Story: Die bösen Roboter des Robo-Kaisers haben Dino-Babys eingesperrt und die Sternkristalle geklaut.

**Spielen:** https://cronotox123.github.io/Yuki-koop/
1. Michi: „Spiel starten“ → Held wählen → 4-stelliger Raum-Code erscheint (bleibt nach Neuladen gleich).
2. Yuki: Link mit `?raum=CODE` öffnen (oder „Mitspielen“ + Code eintippen) → Held wählen → los.
3. Steuerung: Laufen WASD/Pfeile · Angreifen Leertaste · Team-Kraft E · Gefühls-Blasen 1/2/3 (Herz, Daumen, Winken) · Pause Esc. Gamepad geht auch.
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
- 10 Hüte zum Freischalten (Kristalle werden pro PC über alle Spiele gesammelt)
- 4 Welten, 12 Level (je zwei Abenteuer-Level + Boss):
  1. Urzeit-Dschungel (Team-Schalter + Tor, Käfige), Dino-Tal (Farb-Schalter rot/blau, Teleporter zur Insel) → Boss Robo-König
  2. Feuerberg (Feuer-Düsen, Team-Felsblock), Lava-Fluss (Hebel → Brücke) → Boss Robo-Rex (Feuerkugel-Ringe)
  3. Eis-Gletscher (Rutsch-Eis, Halte-Schalter + Energie-Tür), Eis-Labyrinth (Eisblöcke auf Schalter schubsen,
     festgefahrene Blöcke rutschen nach 7 s zurück) → Boss Mammut-Bot (rammt, ist dann benommen)
  4. Robo-Festung (Förderbänder), Teleporter-Halle (4 Teleporter-Paare, Farb-Barrieren) → Endboss Robo-Kaiser (3 Phasen)
- Nach dem Endboss (final: true) freigeschaltet: Bonus-Level Dino-Park und Welt 5 Weltraum (Mond-Basis, Sternen-Brücke,
  Boss Ufo-Kapitän, Gegner Ufo 'u', Theme weltall mit Sternen-Leere statt Wasser, Licht-Brücke, Song weltall)
- Bilder-Geschichte ohne Worte beim ersten Start (localStorage koop-story), 📖 im Titel
- Leicht-Modus 🐣 (localStorage koop-easy, nur Gastgeber): Gegner-Leben x0.6 (Bosse x0.65), Schutzzeit 2.2 s
- Sammel-Album 📒 (localStorage koop-album, Events alb/ab aus killEnemy und Käfig)
- Sieg-Bildschirm mit Feuerwerk, tanzenden Helden und Abspann (Bosse laufen mit Herzchen vorbei)
- Koop: Retten per Blase, Team-Kraft (beide E = Team-Blitz), gemeinsame Kristalle, Zielpfeil, Freund-Pfeil, Denkblasen,
  Gefühls-Blasen (Taste 1/2/3) zum Verständigen ohne Worte
- Reit-Dinos (je zwei in den ersten Leveln jeder Welt): 25 s reiten, schneller, rammt kleine Gegner, fängt einen Treffer ab
- Flug-Dino 'V' (20 s, move() mit flying=true über ~; steigt über Leere erst an Land ab)
- Gerettete Dino-Babys folgen den Helden (nur Grafik, max. 6)
- Geheimverstecke hinter Riss-Steinen (Z, 3 Treffer) in 6 Leveln
- Gegner: Schrott-Bot, Drohne, Panzer-Bot (rammt), Kanonen-Turm, Bomben-Bot (explodiert), Schild-Bot (nur von hinten)
- Level-Auswahl im Warteraum (gesperrte Level mit Schloss)
- Musik je Welt (Schlagzeug, Bass, Melodie), Effekte, keine Sprache
- Getestet: alle 12 Level per Bot durchgespielt, Erreichbarkeits-Prüfung aller Karten, 3 Prüfrunden (Menüs, Online-Sync,
  Neuladen, Wiederverbinden, neue Rätsel), Tests übers echte Internet auf Michis PC (stabil, keine Fehler)

## Abwechslungs-Update (16.12. abends, noch NICHT live)
- Jedes Level hat jetzt einen Auftrag, der am Anfang als Bild-Karte erscheint und oben als Symbole mitzählt;
  das Portal zeigt das Auftrags-Symbol. Zielpfeil zeigt immer auf das nächste passende Ziel.
- Aufträge: Sterne, Eier ins Nest tragen (Dino-Tal), Fußball mit Robo-Torwart (neu: Dino-Fußball), alle Babys befreien
  (Feuerberg gespiegelt), Fackeln in der dunklen Höhle anzünden (neu: Dunkle Höhle), Dieb-Bots fangen (Lava-Fluss),
  Dino-Mama gegen 3 Roboter-Wellen beschützen (neu: Iglu-Wache), Flucht vor dem Riesen-Robo nach oben (neu: Flucht aus
  der Fabrik), Merk-Rätsel mit 4 Farb-Feldern statt Team-Schalter (Robo-Festung), Raketen-Teile zur Rakete (Mond-Basis),
  40 Kristalle (Bonus). Eis-Gletscher und Sternen-Brücke sind gespiegelt (Start auf der anderen Seite).
- Neue Level-Felder in levels.js: goal, need, waves, dark, flip. Reihenfolge über LEVEL_ORDER; alter Spielstand
  (koop-max) wird einmalig umgerechnet (koop-lv-v=2).
- Tests: Prüfskripte in /home/user/tools (logic.js, logic2.js, net.js, reach.js) – gehen mit dem Container verloren.

## Update 16.12. (30 Level, Grafik)
- Neue Ideen: Malen (q, Putz-Bot p wischt weg), Baby-Herde (Y folgt dem Helden, ins Nest N), Zielscheiben (x), Strömungen ({ }),
  Robo-Qualle A, Robo-Krabbe C, neue Welt Korallen-Riff (Thema meer, Musik meer) mit Boss Robo-Krake.
- Grafik: weiche Wand-Schatten, Boden-Details, bewegtes Wasser/Lava/Sterne, Wetter-Teilchen je Welt, Vignette, Hieb-Bögen.
- 30 Level (LEVEL_ORDER2). Spielstand-Umrechnung koop-lv-v=3. GAME_VERSION 4.

## Offen / Risiken
- Echter Test mit Yuki an ihrem PC steht aus. Strenge Router: PeerJS-TURN antwortet nicht (getestet mit ?relay=1).
  Deshalb Notfall-Umweg in net.js: nach 20 s ohne WebRTC laufen die Daten über öffentliche MQTT-Broker (EMQX, HiveMQ),
  Snapshots dann 10/s. Testschalter: ?mqtt=1 (sofort Umweg), ?mqtthost=ws://... (eigener Broker).
- Schwierigkeit nach dem ersten echten Spiel anpassen (Boss-Leben, Gegnerzahl).

## Plan Session 2+
- Echtes Probespiel Michi + Yuki (🐣 Leicht) auswerten: zu schwer/leicht, Verständnis der Bilder-Hinweise, Tempo
- Was Yuki gefällt ausbauen: mehr Reit-Tiere (Flug-Dino), neue Welt (Unterwasser), mehr Hüte
- Zeitrennen
- Evtl. Touch-Steuerung für Tablet; Gamepad im Titelmenü (dort noch keine Tasten-Navigation)

## Update 16.12. abends: Dino-Dorf (Version 5)
- Auf jeder Karte 10 versteckte Baby-Dinos (Ecken, Sackgassen, bis zu 3 in Büschen), automatisch platziert (js/game.js placeKids), Zähler oben links.
- Gefundene Babys laufen in Dreier-Reihen hinterher und bleiben bis zum nächsten Boss (auch nach Neuladen, koop-folger).
- Nach jedem Boss: Dino-Dorf-Szene (js/dorf.js). Helden kommen durchs Blumentor, die Babys hüpfen einzeln im Glitzerbogen ins Dorf.
  Ab 1/10/22/35/50/70/95 Dinos: Schaukel, Rutsche, Wasserrutsche, Fußball, Trampolin, Karussell, Riesenrad. Dorf-Opa mit wechselndem Spaß (baut, purzelt, wird nass, Ball an den Kopf, Party).
- Dorf auch im Menü (🏡). Speicher: koop-dorf, koop-dorf-besuch.

## Update 16.12. nachts (Version 6, noch nicht live)
- Versteckte Babys: Herz-Hinweise nach dem Auftrag (oder nach 2 Min), schlafende Babys (mit Hieb wecken), Rekord pro Level in der Level-Auswahl (koop-kids).
- Babys helfen im Kampf (springen nahe Roboter an), Dorf-Opa schenkt 3 Kristalle pro Baby, 4 neue Hüte, Album mit Dorf.
- Schönere Drohne, Kanone, Bomben-Bot, Ufo. Dorf-Musik.
- Neue Welt 7 "Wolken-Insel" (nach dem Korallen-Riff): Sprung-Pilze '@' werfen über Himmel-Lücken '~', Ziel 'race' (Renn-Robo '&', raceSpeed),
  Regenbogen malen, Schwebe-Inseln, Boss Blitz-Wolke (Blitz-Einschläge mit gelbem Warnkreis). 35 Level, Spielstand-Umrechnung koop-lv-v=4.
- Neue Welt 8 "Dschungel-Tempel" (nach den Wolken): Steinköpfe '(' ')' '!' rollen Kugeln (Schuss-Art 'stein'), Tempel-Rennen, dunkler Tempel,
  Boss Stein-Golem (stampft, Kugeln in alle Richtungen). Jetzt 40 Level. Dorf: Babys wachsen (koop-dorf-wellen), antippen, 2 neue Opa-Szenen.
- Neue Welt 9 "Piraten-Bucht": Schatzsuche (Ziel 'treasure': Truhen 'E' zum Piratenschiff 'N'), Robo-Piraten '$', Robo-Papageien '%',
  Boss Robo-Kapitän (Kanonen-Salven, Säbel-Sprung, ruft Papageien). Version 6 mit 45 Level am 16.12. 21:24 live.

## Update 16.12. spät (Version 7, noch nicht live)
- Neue Welt 10 "Fossilien-Wüste": Ziel 'fossil' (Grab-Stellen 'E' 3x hauen -> Knochen -> zum Museum 'N', Skelett wächst), Skorpion-Bot 's',
  Robo-Geier 'n', Wüsten-Rennen, Boss Robo-Sandwurm (wühlt unter dem Sand, nur aufgetaucht verwundbar). 50 Level.
- Level-Auswahl als Welt-Zeilen, Boss-Karte "Helden VS Boss", Verstecke passend zur Welt (Fass, Krug, Wolke, Seetang, Kiste, Steppenläufer),
  Babys tanzen im Kreis, wenn der Held stillsteht. Dorf: Achterbahn (130), Ballon (180), Feuerwerk (250), Ball werfen durch Antippen.
- Danach: besiegte Bosse werden lieb (G.friendBoss, x[15]), bunte Babys (Art.babyKind: grün/blau/rosa, jedes 10. golden),
  Dorf nachts (19-7 Uhr Ortszeit) mit Mond/Laternen/Glühwürmchen, Hüte Cowboy + Regenbogen (17 Hüte), Treibsand ';' in der Wüste (45 % Tempo).
