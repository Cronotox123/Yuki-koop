// Spielwelt: Simulation (läuft beim Gastgeber) + Darstellung (auf beiden PCs)
'use strict';
const ENEMY_DEF = {
  schrottbot:      { hp: 2,  speed: 70,  r: 16, gems: 0.6 },
  drohne:   { hp: 1,  speed: 115, r: 14, gems: 0.5, flying: true },
  panzerbot:  { hp: 4,  speed: 60,  r: 20, gems: 1 },
  megabot: { hp: 40, speed: 0,   r: 52, gems: 0, boss: true },
  kanone:  { hp: 2,  speed: 0,   r: 16, gems: 0.8 },
  lavarex:    { hp: 50, speed: 55,  r: 50, gems: 0, boss: true },
  frostbot:   { hp: 60, speed: 0,   r: 46, gems: 0, boss: true },
  bombenbot:  { hp: 1,  speed: 95,  r: 15, gems: 0.7 },
  schildbot:  { hp: 3,  speed: 55,  r: 18, gems: 1 },
  kaiser:     { hp: 95, speed: 50,  r: 52, gems: 0, boss: true },
  ufo:        { hp: 2,  speed: 100, r: 16, gems: 0.8, flying: true },
  ufoboss:    { hp: 80, speed: 70,  r: 54, gems: 0, boss: true },
  dieb:       { hp: 3,  speed: 150, r: 16, gems: 0, coward: true },      // Dieb-Bot: rennt mit einem Stern weg
  torwart:    { hp: 99, speed: 95,  r: 22, gems: 0, inv: true, coward: true }, // Robo-Torwart beim Fußball
  riese:      { hp: 99, speed: 120, r: 40, gems: 0, inv: true },          // Riesen-Robo: jagt die Helden (Flucht-Level)
  qualle:     { hp: 1,  speed: 95,  r: 14, gems: 0.6, flying: true },     // Robo-Qualle (Riff)
  krabbe:     { hp: 3,  speed: 80,  r: 17, gems: 0.8 },                   // Robo-Krabbe (läuft seitwärts)
  putzbot:    { hp: 2,  speed: 70,  r: 16, gems: 0.7 },                   // Putz-Bot: wischt angemalte Felder weg
  krake:      { hp: 75, speed: 60,  r: 54, gems: 0, boss: true },
  renner:     { hp: 99, speed: 150, r: 18, gems: 0, inv: true, flying: true }, // & Renn-Robo (Wolken-Rennen)
  piratbot:   { hp: 2,  speed: 85,  r: 16, gems: 0.7 },                   // $ Robo-Pirat
  papagei:    { hp: 1,  speed: 120, r: 14, gems: 0.5, flying: true },     // % Robo-Papagei
  kapitaen:   { hp: 85, speed: 60,  r: 50, gems: 0, boss: true },         // Boss: Robo-Piratenkapitän
  skorpibot:  { hp: 2,  speed: 80,  r: 16, gems: 0.7 },                   // s Skorpion-Bot
  geier:      { hp: 1,  speed: 110, r: 14, gems: 0.5, flying: true },     // n Robo-Geier
  sandwurm:   { hp: 55, speed: 0,   r: 50, gems: 0, boss: true },         // Boss: Robo-Sandwurm (taucht unter)
  steingolem: { hp: 90, speed: 50,  r: 50, gems: 0, boss: true },        // Boss: Stein-Golem (Tempel)
  blitzwolke: { hp: 80, speed: 55,  r: 60, gems: 0, boss: true, flying: true }, // Boss: Blitz-Wolke         // Boss: Robo-Krake
};
// Ziele der Level (Auftrag): wird am Anfang als Bild-Karte gezeigt und oben angezeigt
const GOALS = ['fossil', 'treasure', 'race', 'paint', 'herd', 'targets', 'stars', 'eggs', 'parts', 'rescue', 'ball', 'lights', 'thieves', 'waves', 'escape', 'gems', 'boss'];
const SPAWN_CH = { e: 'schrottbot', f: 'drohne', r: 'panzerbot', z: 'kanone', y: 'bombenbot', k: 'schildbot', u: 'ufo', d: 'dieb', t: 'torwart', J: 'riese', A: 'qualle', C: 'krabbe', p: 'putzbot', $: 'piratbot', '%': 'papagei', s: 'skorpibot', n: 'geier' };
const MAX_HP = 5;
const DOWN_T = 10; // Sekunden in der Blase, bis man von allein zurückkommt

// Sammel-Album (pro PC): befreite Dino-Babys und besiegte Bosse
const Album = {
  get() { try { return Object.assign({ baby: 0, trici: 0, boss: {} }, JSON.parse(localStorage.getItem('koop-album') || '{}')); } catch (e) { return { baby: 0, trici: 0, boss: {} }; } },
  add(kind, what) {
    const a = this.get();
    if (kind === 'baby') { if (what === 'trici') a.trici++; else a.baby++; }
    else if (kind === 'boss' && typeof what === 'string') a.boss[what] = (a.boss[what] || 0) + 1;
    try { localStorage.setItem('koop-album', JSON.stringify(a)); } catch (e) {}
  },
};
const Bank = {
  get() { try { return +(localStorage.getItem('koop-schatz') || 0); } catch (e) { return 0; } },
  add(n) { try { localStorage.setItem('koop-schatz', String(this.get() + n)); } catch (e) {} },
};
const Game = (() => {
  let G = null;
  const key = (x, y) => y * 1000 + x;

  function newPlayer(idx, hero) {
    return { idx, hero, hat: 'none',  x: 0, y: 0, vx: 0, vy: 0, fx: idx ? -1 : 1, ax: idx ? -1 : 1, ay: 0, moving: false, hp: MAX_HP, inv: 0,
             atkT: 0, cd: 0, down: false, rv: 0, spReady: 0, tp: 0, here: true, tx: 0, ty: 0, ult: 0, ultT: 0 };
  }

  function create(role, heroes, myIdx) {
    G = { role, myIdx, lv: -1, time: 0, nextId: 1, players: [newPlayer(0, heroes[0]), newPlayer(1, heroes[1])],
          gems: 0, team: 0, events: [], outEvents: [], particles: [], texts: [], banner: null, shake: 0,
          bothDownT: 0, teamSaid: false, plateHintT: 0, plateHintSaid: false, partnerHere: role !== 'host', won: false };
    // Baby-Dinos, die gerade hinterherlaufen, bleiben auch nach dem Neuladen
    try { if (role !== 'client') { G.babies = +(localStorage.getItem('koop-folger') || 0) || 0; G.chain = JSON.parse(localStorage.getItem('koop-kette') || 'null'); } } catch (e) {}
    chainFix();
    return G;
  }

  function load(lv) {
    const L = LEVELS[lv]; if (!L) return;
    G.lv = lv; G.level = L; G.shipRow = null; G.balRows = null; G.seenE = new Map(); G.ePrev = null; G.idleP = null; G.bars = null; G.teamFlash = null; G.scorch = null; G.flyStars = null; G.portSeen = false; G.joyT = null; G.paintSeen = null; G.koAt = null; G.loadT = G.time; G.steps = []; G.H = L.map.length; G.W = L.map[0].length;
    G.grid = L.map.map(r => r.split(''));
    G.enemies = []; G.shots = []; G.items = []; G.bushes = new Map(); G.gates = []; G.plates = []; G.cages = new Map(); G.flags = [];
    G.rocks = new Map(); G.vents = []; G.holds = []; G.doors = []; G.doorOpen = false;
    G.switches = []; G.redUp = true; G.levers = []; G.bridgeOn = false; G.iceblocks = new Map(); G.teles = []; G.cracks = new Map(); G.crackCd = {}; G.digs = new Map();
    G.portal = null; G.stars = 0; G.starsTotal = 0; G.gatesOpen = false; G.bossDead = false; G.friendBoss = null; G.plateHintSaid = false;
    G.particles = []; G.texts = [];
    // neue Level-Ziele und Rätsel
    G.nest = null; G.delivered = 0; G.eggTotal = 0; G.ball = null; G.goalTiles = []; G.score = 0; G.torches = []; G.guard = null;
    G.hatches = []; G.wave = null; G.simonTiles = []; G.simon = null; G.goalDone = false; G.goalDoneT = 0; G.levelGems = 0; G.cageTotal = 0; G.lavaTiles = [];
    G.paint = new Map(); G.herd = []; G.paintN = 0; G.strikes = []; G.racerHome = null; G.rollers = [];
    G.dorf = null; G.kids = [0, 0]; G.kidBush = new Set(); G.lvT0 = G.time; G.babyHits = [];
    G.dark = !!L.dark; G.cardT = L.boss ? 0 : 4.8; G.bossCard = L.boss ? 3.4 : 0; G.iris = 0;
    try { G.easy = G.role !== 'client' && localStorage.getItem('koop-easy') === '1'; } catch (e) { G.easy = false; }
    // Zielhelfer für den Laser: in Leicht immer an, in Normal an (abschaltbar mit 🎯)
    try { G.aim = G.easy || localStorage.getItem('koop-aim') !== '0'; } catch (e) { G.aim = true; }
    for (const p of G.players || []) { p.ride = 0; p.rideHome = null; p.rideCd = 0; p.carry = null; p.carryHome = null; }
    const spawns = [];
    let cageN = 0;
    for (let y = 0; y < G.H; y++) for (let x = 0; x < G.W; x++) {
      const ch = G.grid[y][x], cx = x * TILE + 24, cy = y * TILE + 40;
      let floor = '.';
      if (ch === 'B') G.bushes.set(key(x, y), true);
      else if (ch === 'Z') { G.cracks.set(key(x, y), 3); floor = 'Z'; }
      else if (ch === 'G') { G.gates.push({ x, y }); floor = 'G'; }
      else if (ch === 'Q') { G.holds.push({ x, y, on: false }); }
      else if (ch === 'D') { G.doors.push({ x, y }); floor = 'D'; }
      else if (ch === 'P') { G.plates.push({ x, y, on: false }); }
      else if (ch === 'K') { G.cages.set(key(x, y), { x, y, hp: 3, animal: cageN++ % 2 ? 'trici' : 'baby' }); floor = 'K'; G.cageTotal++; }
      else if (ch === 'E' && L.goal === 'fossil') { G.digs.set(key(x, y), 3); G.eggTotal++; }
      else if (ch === 'E') { const it = addItem(L.goal === 'parts' ? 'part' : L.goal === 'treasure' ? 'chest' : 'egg', cx, cy); it.hx = cx; it.hy = cy; G.eggTotal++; }
      else if (ch === 'N') G.nest = { x, y };
      else if (ch === '0') G.ball = { x: cx, y: cy - 10, vx: 0, vy: 0, hx: cx, hy: cy - 10, gone: 0 };
      else if (ch === 'g') { G.goalTiles.push({ x, y }); floor = 'g'; }
      else if (ch === 'j') { G.torches.push({ x, y, lit: false }); floor = 'j'; }
      else if (ch === 'x') { G.torches.push({ x, y, lit: false, target: true }); floor = 'j'; }
      else if (ch === 'q') { G.paint.set(key(x, y), 0); G.paintN++; floor = 'q'; }
      else if (ch === 'Y') { const it = addItem('lost', cx, cy); it.hx = cx; it.hy = cy; it.kind = G.eggTotal % 2 ? 'trici' : 'baby'; G.eggTotal++; }
      else if (ch === '{' || ch === '}' || ch === '@') floor = ch;
      else if (ch === '(' || ch === ')' || ch === '!') { G.rollers.push({ x, y, d: ch, ph: (x * 0.7 + y * 0.3) % 3.4 }); floor = ch; }
      else if (ch === '&') { G.racerHome = { x: cx, y: cy }; if (G.role !== 'client') addEnemy('renner', cx, cy); }
      else if (ch === 'W') G.guard = { x: cx, y: cy, hp: 0, maxHp: 0, faint: 0 };
      else if (ch === 'h') { G.hatches.push({ x, y, open: 0 }); floor = 'h'; }
      else if (ch === 'c') { G.simonTiles.push({ x, y, col: G.simonTiles.length % 4, glow: 0 }); floor = 'c'; }
      else if (ch === 'm') { G.simon = { x, y, seq: [], prog: 0, showT: -99, ok: false, failT: -99, seen: false }; floor = 'm'; }
      else if (ch === 'F') G.flags.push({ x, y, on: false });
      else if (ch === 'O') G.rocks.set(key(x, y), { x, y, ox: 0, oy: 0, push: [null, null] });
      else if (ch === 'v') { G.vents.push({ x, y }); floor = 'v'; }
      else if (ch === 'S') { G.switches.push({ x, y, cd: 0 }); floor = 'S'; }
      else if (ch === 'a' || ch === 'b' || ch === 'w') { floor = ch; }
      else if (ch === 'L') { G.levers.push({ x, y }); floor = 'L'; }
      else if (ch === 'I') { G.iceblocks.set(key(x, y), { x, y, sx: x, sy: y, dx: 0, dy: 0, mt: 0, idle: 0 }); floor = 'i'; }
      else if (ch === 'T') { G.teles.push({ x, y }); }
      else if (ch === 'X') G.portal = { x, y, open: false };
      else if (ch === 'o') addItem('coin', cx, cy);
      else if (ch === 'H') addItem('heart', cx, cy);
      else if (ch === 'U') addItem('ride', cx, cy);
      else if (ch === 'V') addItem('fly', cx, cy);
      else if (ch === '*') { addItem('star', cx, cy); G.starsTotal++; }
      else if (ch === '1' || ch === '2') spawns[+ch - 1] = { x: cx, y: cy };
      else if (SPAWN_CH[ch]) { if (G.role !== 'client') addEnemy(SPAWN_CH[ch], cx, cy); if (ch === 'd') G.starsTotal++; }
      else if (ch === 'M') { if (G.role !== 'client') addEnemy(L.boss, cx, cy); }
      else floor = ch;
      if (!['#', 'R', '~', ',', '^', 'G', 'K', 'B', 'v', 'i', 'D', '<', '>', 'S', 'a', 'b', 'w', 'L', 'Z', 'g', 'j', 'h', 'c', 'm', 'q', '{', '}', '@', '(', ')', '!', ';'].includes(floor)) floor = '.';
      if (floor === '~') G.lavaTiles.push({ x, y });
      if (ch === 'B') floor = 'B';
      G.grid[y][x] = floor;
    }
    // Dinge auf dem Eis liegen auch auf Eis (sonst gäbe es weiße Löcher)
    for (let y = 0; y < G.H; y++) for (let x = 1; x < G.W - 1; x++) {
      const o = L.map[y][x];
      if (G.grid[y][x] === '.' && o !== '.' && (L.map[y][x - 1] === 'i' || L.map[y][x + 1] === 'i')) G.grid[y][x] = 'i';
    }
    G.spawns = spawns; G.checkpoint = spawns.slice();
    G.goal = L.goal || (L.boss ? 'boss' : 'stars');
    if (G.guard) { G.guard.maxHp = G.guard.hp = G.easy ? 8 : 6; }
    if (L.waves) G.wave = { i: 0, done: 0, total: L.waves.length, queue: [], spawnT: 0, pause: 5, hatch: 0 };
    if ((G.goal === 'escape' || G.goal === 'race') && G.portal) G.portal.open = true;
    if (G.goal === 'race' && G.portal) for (const e of G.enemies) if (e.type === 'renner') { e.path = racePath(e.x, e.y); e.state = 'wait'; e.t = 4.8 + 3; e.cd = 3; }
    G.players.forEach((p, i) => { const s = spawns[i] || spawns[0]; p.x = p.tx = s.x; p.y = p.ty = s.y; p.down = false; p.hp = MAX_HP; p.inv = 1; p.downT = 0; p.tp++; p.vx = p.vy = 0; });
    if (G.role !== 'client') { placeKids(lv, spawns[0]); chainFix(); try { localStorage.setItem('koop-folger', String(G.babies || 0)); localStorage.setItem('koop-kette', JSON.stringify(G.chain)); } catch (e) {} }
    G.bg = Art.prerender(L, G.grid, G.W, G.H);
    Sound.music(L.music);
    showBanner(L.name, L.boss ? L.intro : '');
  }
  // Auf jeder Karte verstecken sich mindestens 10 Baby-Dinos (in Ecken, Sackgassen und Büschen)
  const KIDS = 10;
  function placeKids(lv, start) {
    if (!start) return;
    let seed = (lv + 1) * 9301 + 49297; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const sx = Math.floor(start.x / TILE), sy = Math.floor(start.y / TILE);
    const pass = (x, y) => { if (x < 0 || y < 0 || x >= G.W || y >= G.H) return false; const ch = G.grid[y][x]; return !'#R~jmSL()!'.includes(ch); };
    const seen = new Map([[key(sx, sy), 0]]), q = [[sx, sy]];
    while (q.length) {
      const [x, y] = q.shift(), d = seen.get(key(x, y));
      const nb = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
      const ti = G.teles.findIndex(t => t.x === x && t.y === y); if (ti >= 0 && G.teles[ti ^ 1]) nb.push([G.teles[ti ^ 1].x, G.teles[ti ^ 1].y]);
      // Sprung-Pilze: über die Lücke zur anderen Seite
      if (G.grid[y][x] === '@') for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = 1, gap = 0; k <= 7; k++) { const nx = x + ax * k, ny = y + ay * k; if (nx < 0 || ny < 0 || nx >= G.W || ny >= G.H) break; const ch = G.grid[ny][nx]; if (ch === '~') { gap++; continue; } if (gap && pass(nx, ny)) nb.push([nx, ny]); break; }
      for (const [nx, ny] of nb) if (pass(nx, ny) && !seen.has(key(nx, ny))) { seen.set(key(nx, ny), d + 1); q.push([nx, ny]); }
    }
    const busy = new Set();
    for (const it of G.items) busy.add(key(Math.floor(it.x / TILE), Math.floor((it.y - 10) / TILE)));
    for (const o of [...G.plates, ...G.holds, ...G.flags, ...G.vents, ...G.teles, ...G.torches, ...G.simonTiles, ...G.hatches, ...G.goalTiles]) busy.add(key(o.x, o.y));
    if (G.portal) busy.add(key(G.portal.x, G.portal.y)); if (G.nest) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) busy.add(key(G.nest.x + dx, G.nest.y + dy));
    for (const e of G.enemies) busy.add(key(Math.floor(e.x / TILE), Math.floor((e.y - 10) / TILE)));
    const wall = (x, y) => x < 0 || y < 0 || x >= G.W || y >= G.H || '#RB'.includes(G.grid[y][x]);
    const cand = [], bushes = [];
    for (const [k, d] of seen) {
      const x = k % 1000, y = Math.floor(k / 1000), ch = G.grid[y][x];
      if (d < 5 || busy.has(k)) continue;
      if (ch === 'B') { bushes.push([x, y, rnd()]); continue; }
      if (ch !== '.' && ch !== ',') continue;
      if (G.rocks.has(k) || G.iceblocks.has(k)) continue;
      let w = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && wall(x + dx, y + dy)) w++;
      cand.push([x, y, w + rnd() * 3 + Math.min(4, d / 12)]);
    }
    cand.sort((a, b) => b[2] - a[2]);
    const got = [];
    const far = (x, y, m) => got.every(g => Math.max(Math.abs(g[0] - x), Math.abs(g[1] - y)) >= m);
    // ein paar verstecken sich in Büschen (Busch kaputt hauen!)
    bushes.sort((a, b) => a[2] - b[2]);
    for (const [x, y] of bushes) { if (got.length >= 3) break; if (far(x, y, 4)) { got.push([x, y]); G.kidBush.add(key(x, y)); } }
    for (const m of [5, 4, 3, 2, 1]) for (const [x, y] of cand) { if (got.length >= KIDS) break; if (far(x, y, m)) got.push([x, y]); }
    G.kids = [0, got.length];
    // jedes dritte Baby schläft: erst mit einem Hieb oder Schuss in der Nähe aufwecken
    let n = 0; for (const [x, y] of got) if (!G.kidBush.has(key(x, y))) addItem(n++ % 3 === 1 ? 'kidz' : 'kid', x * TILE + 24, y * TILE + 40);
  }
  function addItem(type, x, y) { const it = { id: G.nextId++, type, x, y }; G.items.push(it); return it; }
  // Baby-Schlange: je Held eine Kette (Buchstabe je Baby: b=grün, t=blau, p=rosa, g=gold), neue Babys hängen sich hinten an
  const KCODE = { baby: 'b', trici: 't', pink: 'p', gold: 'g' }, KNAME = { b: 'baby', t: 'trici', p: 'pink', g: 'gold' };
  function chainFix() {
    if (!Array.isArray(G.chain) || G.chain.length !== 2) G.chain = ['', ''];
    const n = Math.max(0, G.babies || 0); let tot = G.chain[0].length + G.chain[1].length;
    while (tot > n) { const i = G.chain[0].length >= G.chain[1].length ? 0 : 1; G.chain[i] = G.chain[i].slice(0, -1); tot--; }
    while (tot < n) { const i = G.chain[0].length <= G.chain[1].length ? 0 : 1; G.chain[i] += KCODE[Art.babyKind(tot)] || 'b'; tot++; }
  }
  function addBaby(pi, kind) { chainFix(); const i = pi === 1 ? 1 : 0; G.chain[i] += KCODE[kind] || 'b'; G.babies = (G.babies || 0) + 1; }
  function addEnemy(type, x, y) {
    const d = ENEMY_DEF[type];
    // Leicht-Modus (🐣): Gegner haben weniger Leben
    const hp = G.easy ? Math.max(1, Math.ceil(d.hp * (d.boss ? 0.65 : 0.6))) : d.hp;
    const e = { id: G.nextId++, type, x, y, hp, maxHp: hp, r: d.r, fx: 1, hurt: 0, state: 'idle', t: U.rand(0, 1.5), vx: 0, vy: 0, kx: 0, ky: 0, z: 0, homeX: x, homeY: y };
    G.enemies.push(e); return e;
  }

  // ---------- Kollision ----------
  function solidAt(tx, ty, flying) {
    if (tx < 0 || ty < 0 || tx >= G.W || ty >= G.H) return true;
    const ch = G.grid[ty][tx];
    if (ch === '#' || ch === 'R') return true;
    if (ch === '~') return !flying;
    if (ch === 'B') return G.bushes.has(key(tx, ty));
    if (ch === 'Z') return G.cracks.has(key(tx, ty));
    if (ch === 'G') return !G.gatesOpen;
    if (ch === 'D') return !G.doorOpen;
    if (ch === 'K') return G.cages.has(key(tx, ty));
    if (ch === 'S' || ch === 'L' || ch === 'j' || ch === 'm' || ch === '(' || ch === ')' || ch === '!') return true;
    if (ch === 'a') return G.redUp;
    if (ch === 'b') return !G.redUp;
    if (ch === 'w') return !G.bridgeOn && !flying;
    if (G.rocks.has(key(tx, ty)) || G.iceblocks.has(key(tx, ty))) return true;
    return false;
  }
  function boxHits(x, y, hw, hh, flying) {
    const x0 = Math.floor((x - hw) / TILE), x1 = Math.floor((x + hw) / TILE), y0 = Math.floor((y - hh) / TILE), y1 = Math.floor((y + hh) / TILE);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (solidAt(tx, ty, flying)) return true;
    return false;
  }
  // bewegt e (Füße bei x,y; Box um y-10) und gibt zurück, ob es angestoßen ist
  function move(e, dx, dy, hw = 13, flying = false) {
    let bumped = false;
    // steckt man schon in etwas Festem (z. B. Tür ging zu), darf man frei herauslaufen
    if (boxHits(e.x, e.y - 10, hw, 9, flying)) {
      const tx = Math.floor(e.x / TILE), ty = Math.floor((e.y - 10) / TILE);
      let cx = tx * TILE + 24, cy = ty * TILE + 24;
      for (let yy = ty - 1; yy <= ty + 1; yy++) for (let xx = tx - 1; xx <= tx + 1; xx++) if (solidAt(xx, yy, flying) && U.dist(e.x, e.y - 10, xx * TILE + 24, yy * TILE + 24) < U.dist(e.x, e.y - 10, cx, cy) + 1) { cx = xx * TILE + 24; cy = yy * TILE + 24; }
      if (U.dist(e.x + dx, e.y - 10 + dy, cx, cy) > U.dist(e.x, e.y - 10, cx, cy)) { e.x += dx; e.y += dy; }
      return true;
    }
    if (dx) { if (!boxHits(e.x + dx, e.y - 10, hw, 9, flying)) e.x += dx; else { bumped = true; slide(e, dx, 0, hw, flying); } }
    if (dy) { if (!boxHits(e.x, e.y - 10 + dy, hw, 9, flying)) e.y += dy; else { bumped = true; slide(e, 0, dy, hw, flying); } }
    return bumped;
  }
  function slide(e, dx, dy, hw, flying) {
    // um Ecken herumrutschen, damit man nicht hängen bleibt
    for (const off of [4, 8, 12]) for (const s of [-1, 1]) {
      if (dx && !boxHits(e.x + dx, e.y - 10 + s * off, hw, 9, flying)) { e.y += s * Math.min(off, 3); return; }
      if (dy && !boxHits(e.x + s * off, e.y - 10 + dy, hw, 9, flying)) { e.x += s * Math.min(off, 3); return; }
    }
  }

  // ---------- Ereignisse (Ton, Effekt, Sprache) ----------
  function emit(ev) { if (G.role === 'host') G.outEvents.push(ev); handleEvent(ev); }
  function handleEvent(ev) {
    const mine = ev.to == null || G.role === 'local' || ev.to === G.myIdx;
    if (ev.s && mine && !(G.role === 'client' && ev.by === G.myIdx)) Sound.play(ev.s);
    if (ev.s === 'coin' && ev.x != null) (G.flyGems = G.flyGems || []).push({ x: ev.x, y: ev.y - 16, t: 0 });
    if (ev.s === 'heart' && ev.x != null && ev.hp != null) (G.flyHearts = G.flyHearts || []).push({ x: ev.x, y: ev.y - 16, t: 0, left: G.role === 'local' ? ev.hp === 0 : ev.hp === G.myIdx });
    if (ev.s === 'win' && ev.alb === 'boss') { G.bossFlash = 0.6; G.koAt = { x: ev.x, y: ev.y, t: G.time }; }
    if (ev.fx === 'star' && !ev.txt && (ev.n === 30 || ev.n === 40) && ev.x != null) (G.flyStars = G.flyStars || []).push({ x: ev.x, y: ev.y - 20, t: 0 });
    if (ev.s === 'team' && ev.fx === 'team') G.teamFlash = { t: 0.75, seed: Math.floor(Math.random() * 1000) };
    if (ev.bars && ev.x != null) { G.bars = G.bars || []; for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.42; G.bars.push({ x: ev.x + (i - 3) * 6, y: ev.y - 24, vx: Math.cos(a) * 170, vy: Math.sin(a) * 260, r: 0, vr: (i - 3) * 4 + 2, t: 0 }); } }
    if (ev.s === 'pop' && ev.x != null && (ev.fx === 'metal' || ev.fx === 'pop')) (G.scorch = G.scorch || []).push({ x: ev.x, y: ev.y + 2, t: 0, r: 14 + Math.random() * 6, a: Math.random() * 3 });
    if (ev.s === 'pop' && ev.x != null) (G.poofs = G.poofs || []).push({ x: ev.x, y: ev.y, t: 0, m: ev.fx === 'metal' || ev.fx === 'pop', r: Math.random() * 6 });
    if (ev.bub) { addBubble(ev.bp, ev.bub, ev.bt || 3); if (ev.bub === 'herz' || ev.bub === 'super' || ev.bub === 'komm') (G.cheer = G.cheer || [])[ev.bp] = G.time; }
    if (ev.alb) Album.add(ev.alb, ev.ab);
    if (ev.fx) burst(ev.x, ev.y, ev.fx, ev.n || 12);
    if (ev.sl) (G.slashes = G.slashes || []).push({ x: ev.sl[0], y: ev.sl[1], a: ev.sl[2], bite: ev.sl[3], px: ev.sl[4], py: ev.sl[5], t: 0, by: ev.by });
    if (ev.strike) (G.strikes = G.strikes || []).push({ x: ev.strike[0], y: ev.strike[1], t: 0, warn: 1.1 });
    if (ev.bh) (G.babyHops = G.babyHops || []).push({ a: ev.bh, t: 0 });
    if (ev.ring) (G.rings = G.rings || []).push({ x: ev.x, y: ev.y - 20, t: 0 });
    if (ev.txt) G.texts.push({ x: ev.x, y: ev.y, txt: ev.txt, t: 1.2, col: ev.col || '#fff' });
    if (ev.banner && mine) showBanner(ev.banner, ev.sub);
    if (ev.shake) G.shake = Math.max(G.shake, ev.shake);
    if (ev.kb != null && G.role === 'client' && ev.kb === G.myIdx) { const p = G.players[G.myIdx]; p.vx = ev.vx; p.vy = ev.vy; p.inv = 1.2; }
    if (ev.win) { G.won = true; G.dorf = null; }
    if (ev.dorf) {
      const [before, add, visit, fin] = ev.dorf;
      G.dorf = { st: 0, before, add, visit, final: !!fin, landed: 0, heroes: G.players.filter(p => p.here).map(p => ({ hero: p.hero, hat: p.hat })) };
      if (G.role === 'client') try { if (dorfCount() < before + add) { localStorage.setItem('koop-dorf', String(before + add)); Dorf.addWave(before, add); } } catch (e) {}
      // Dankeschön vom Dorf-Opa: 3 Kristalle pro Baby (für neue Hüte)
      if (add > 0) Bank.add(add * 3);
      Sound.music('dorf'); G.banner = null;
    }
  }
  function burst(x, y, kind, n) {
    const cols = { pop: ['#c59bff', '#9b5de5', '#fff'], hit: ['#fff', '#ffe066'], leaf: ['#2e9b3c', '#47c057', '#8fd694'], star: ['#ffe066', '#fff', '#ffd23f'],
                   gem: ['#4de3ff', '#fff'], heart: ['#ff3d6e', '#fff'], team: ['#fff', '#ffe066', '#4de3ff', '#ff6fa8'], dust: ['#ccc', '#aaa'], fire: ['#ff8c1a', '#ffd23f', '#ff3d1a'], metal: ['#aaa', '#ddd', '#ffd23f'] }[kind] || ['#fff'];
    n = Math.min(n, Math.max(0, 450 - G.particles.length)); // Obergrenze, damit es bei viel Getümmel nicht ruckelt
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = U.rand(60, kind === 'team' ? 600 : 240);
      G.particles.push({ x, y: y - 16, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, t: U.rand(0.4, 0.9), col: U.pick(cols), r: U.rand(2, kind === 'team' ? 7 : 5) });
    }
  }
  function showBanner(title, sub) { G.banner = { title, sub, t: 3.2 }; }
  // Denkblasen über einem Helden (Bild statt Text)
  function addBubble(idx, kind, t) { if (idx == null) return; G.bubbles = (G.bubbles || []).filter(b => !(b.p === idx && b.kind === kind)); G.bubbles.push({ p: idx, kind, t, t0: t }); }

  // ---------- Simulation (nur Gastgeber / lokal) ----------
  function alivePlayers() { return G.players.filter(p => !p.down && p.here); }
  function nearestPlayer(x, y, noGuard) {
    let best = null, bd = 1e9;
    for (const p of alivePlayers()) { const d = U.dist(x, y, p.x, p.y); if (d < bd) { bd = d; best = p; } }
    // Verteidigen: die Roboter wollen lieber zur Dino-Mama
    if (!noGuard && G.guard && G.guard.hp > 0 && G.wave) { const d = U.dist(x, y, G.guard.x, G.guard.y) * 0.6; if (d < bd) { bd = d / 0.6; best = G.guard; } }
    return [best, bd];
  }

  function controlPlayer(p, inp, dt) {
    // eigene Bewegung (läuft auf dem PC, dem der Held gehört)
    p.cd -= dt; p.inv -= dt; if (p.atkT > 0) p.atkT = Math.max(0, p.atkT - dt * 5);
    if (p.down || G.dorf) { p.moving = false; p.vx = p.vy = 0; p.jump = null; p.jz = 0; return; }
    // Sprung über die Wolken-Lücke
    if (p.jump) {
      const j = p.jump; j.t += dt; const q = Math.min(1, j.t / j.dur);
      p.x = U.lerp(j.x0, j.x1, q); p.y = U.lerp(j.y0, j.y1, q); p.jz = Math.sin(q * Math.PI) * 80; p.moving = true; p.inv = Math.max(p.inv, 0.2);
      if (q >= 1) { p.jump = null; p.jz = 0; burst(p.x, p.y, 'dust', 8); }
      return;
    }
    // Wolken-Rennen: beim Countdown stillstehen
    if (G.goal === 'race' && !G.goalDone && G.enemies.some(e => e.type === 'renner' && e.state === 'wait')) { p.moving = false; return; }
    const h = HEROES[p.hero];
    let sp = h.speed * (p.ultT > 0 && p.hero === 'mecha' ? 1.5 : 1) * (p.atkT > 0 && (h.atk === 'schwert' || h.atk === 'biss') ? 0.6 : 1) * (p.ride > 0 ? (p.rideKind === 'fly' ? 1.3 : 1.45) : 1);
    p.moving = !!(inp.x || inp.y);
    if (p.moving) { p.ax = inp.x; p.ay = inp.y; if (inp.x) p.fx = inp.x > 0 ? 1 : -1; const n = U.norm(p.ax, p.ay); p.ax = n[0]; p.ay = n[1]; }
    const row = G.grid[Math.floor((p.y - 6) / TILE)], tile = row && row[Math.floor(p.x / TILE)];
    if (tile === ';' && !(p.ride > 0 && p.rideKind === 'fly') && !(p.jz > 0)) { sp *= 0.45; if (p.moving && Math.random() < dt * 8) G.particles.push({ x: p.x + U.rand(-10, 10), y: p.y, vx: U.rand(-20, 20), vy: -30, t: 0.5, col: '#d8b070', r: 3 }); } // Treibsand: langsam
    if (tile === 'i') {
      // Eis: man rutscht! (schwer lenkbar, aber nicht zu schwer)
      p.ix = U.lerp(p.ix || 0, inp.x * sp * 1.15, Math.min(1, dt * 1.8)); p.iy = U.lerp(p.iy || 0, inp.y * sp * 1.15, Math.min(1, dt * 1.8));
      const ox = p.x, oy = p.y;
      move(p, (p.ix + p.vx) * dt, (p.iy + p.vy) * dt, 13, p.ride > 0 && p.rideKind === 'fly');
      if (Math.abs(p.x - ox) < Math.abs(p.ix * dt) * 0.5) p.ix *= -0.3;
      if (Math.abs(p.y - oy) < Math.abs(p.iy * dt) * 0.5) p.iy *= -0.3;
      p.moving = p.moving || Math.hypot(p.ix, p.iy) > 30;
      if (Math.hypot(p.ix, p.iy) > 120 && Math.random() < dt * 20) G.particles.push({ x: p.x + U.rand(-8, 8), y: p.y + 10, vx: -p.ix * 0.2, vy: -40, t: 0.4, col: '#ffffff', r: U.rand(2, 4) });
    } else {
      if (tile === '<' || tile === '>') move(p, (tile === '>' ? 130 : -130) * dt, 0, 13, p.ride > 0 && p.rideKind === 'fly');
      if (tile === '{' || tile === '}') move(p, 0, (tile === '}' ? 140 : -140) * dt, 13, p.ride > 0 && p.rideKind === 'fly');
      p.ix = inp.x * sp; p.iy = inp.y * sp;
      move(p, (inp.x * sp + p.vx) * dt, (inp.y * sp + p.vy) * dt, 13, p.ride > 0 && p.rideKind === 'fly');
    }
    p.vx *= Math.pow(0.002, dt); p.vy *= Math.pow(0.002, dt);
    // auf einen Sprung-Pilz gelaufen?
    { const tx = Math.floor(p.x / TILE), ty = Math.floor((p.y - 10) / TILE), r = G.grid[ty];
      if (r && r[tx] === '@' && p.moving && !(p.padCd > 0)) {
        const ax = Math.abs(inp.x) >= Math.abs(inp.y) ? Math.sign(inp.x) : 0, ay = ax ? 0 : Math.sign(inp.y);
        if (ax || ay) for (let k = 1, gap = 0; k <= 7; k++) {
          const nx = tx + ax * k, ny = ty + ay * k; if (nx < 0 || ny < 0 || nx >= G.W || ny >= G.H) break;
          const ch = G.grid[ny][nx];
          if (ch === '~') { gap++; continue; }
          if (solidAt(nx, ny)) break;
          if (gap) { p.jump = { x0: p.x, y0: p.y, x1: nx * TILE + 24, y1: ny * TILE + 34, t: 0, dur: 0.45 + k * 0.06 }; p.padCd = 0.6; p.padSq = { x: tx, y: ty, t: G.time }; G.padHit = { x: tx, y: ty, t: G.time }; Sound.play('hop'); }
          break;
        }
      }
      p.padCd = (p.padCd || 0) - dt; }
    p.telCd = Math.max(0, (p.telCd || 0) - dt);
    if (G.teles.length > 1) {
      // erst wieder teleportieren, wenn man das Feld verlassen hat (kein Hin-und-her beim Stehenbleiben)
      const i = G.teles.findIndex(q => U.dist(p.x, p.y - 10, q.x * TILE + 24, q.y * TILE + 24) < 18);
      if (G.teles.every(q => U.dist(p.x, p.y - 10, q.x * TILE + 24, q.y * TILE + 24) > 30)) p.telArm = true;
      if (i >= 0 && p.telCd <= 0 && p.telArm !== false) { const o = G.teles[i ^ 1]; if (o) { p.telArm = false; p.x = o.x * TILE + 24; p.y = o.y * TILE + 34; p.telCd = 1.2; p.ix = p.iy = 0; burst(p.x, p.y, 'team', 20); Sound.play('portal'); } }
    }
    p.x = U.clamp(p.x, 20, G.W * TILE - 20); p.y = U.clamp(p.y, 30, G.H * TILE - 4);
  }

  function attack(p) {
    if (G.dorf) { if (G.dorf.st > Math.min(4, Dorf.arrEnd(G.dorf))) G.dorf.skip = true; return; }
    if (p.down) return;
    const h = HEROES[p.hero];
    p.atkT = 1;
    for (const it of G.items) if (it.type === 'kidz' && U.dist(p.x, p.y, it.x, it.y) < 110) { it.type = 'kid'; it.wake = G.time; emit({ s: 'hop', fx: 'star', x: it.x, y: it.y, n: 12, txt: '❗', col: '#ffe066' }); }
    if (G.ball) kickBall(p, 640);
    if (h.atk === 'schwert' || h.atk === 'biss') {
      // Nahkampf: großer Hieb-Bogen vor dem Helden + kleiner Bereich direkt am Körper (leichter zu treffen)
      const al = Math.hypot(p.ax, p.ay) || 1, ax = p.ax / al, ay = p.ay / al;
      const hx = p.x + ax * 34, hy = p.y - 14 + ay * 34;
      emit({ s: h.atk === 'biss' ? 'bite' : 'swing', by: p.idx, sl: [Math.round(hx), Math.round(hy), +Math.atan2(ay, ax).toFixed(2), h.atk === 'biss' ? 1 : 0, Math.round(p.x), Math.round(p.y - 30)] });
      hitArea(hx, hy, h.atk === 'biss' ? 54 : 56, 1, p);
      hitArea(p.x, p.y - 14, 30, 1, p);
    } else if (h.atk === 'laser') {
      emit({ s: 'shoot', by: p.idx });
      const sx = p.x + p.ax * 20, sy = p.y - 22 + p.ay * 14;
      let vx = p.ax, vy = p.ay, dmg = 1;
      if (G.aim) {
        // weicher Zielhelfer: nächster Gegner grob in Blickrichtung (bis ~60°), dafür 70 % Schaden
        const al = Math.hypot(p.ax, p.ay) || 1; let best = null, bd = 430;
        for (const e of G.enemies) {
          if (e.hp <= 0) continue;
          const dx = e.x - sx, dy = e.y - 12 - (e.z || 0) - sy, d = Math.hypot(dx, dy);
          if (d < bd && d > 1 && (dx * p.ax + dy * p.ay) / (d * al) > 0.5) { bd = d; best = [dx / d, dy / d]; }
        }
        if (best) { vx = best[0]; vy = best[1]; dmg = 0.7; }
      }
      const vl = Math.hypot(vx, vy) || 1;
      G.shots.push({ id: G.nextId++, kind: 'laser', x: sx, y: sy, vx: vx / vl * 560, vy: vy / vl * 560, t: 0.75, dmg, owner: p.idx });
    } else {
      emit({ s: 'fire', by: p.idx });
      for (const a of [-0.3, 0, 0.3]) {
        const ang = Math.atan2(p.ay, p.ax) + a;
        G.shots.push({ id: G.nextId++, kind: 'feuer', x: p.x + p.ax * 18, y: p.y - 30, vx: Math.cos(ang) * 340, vy: Math.sin(ang) * 340, t: 0.38, dmg: 1, owner: p.idx, pierce: true, hitIds: [] });
      }
    }
  }
  function hitArea(hx, hy, r, dmg, p) {
    for (const e of G.enemies) if (U.dist(hx, hy, e.x, e.y - 12 - (e.z || 0)) < r + e.r && (e.z || 0) < 30) damageEnemy(e, dmg, p.x, p.y, p);
    hitTilesAround(hx, hy + 10, r * 0.8);
  }
  function hitTilesAround(x, y, r) {
    const x0 = Math.floor((x - r) / TILE), x1 = Math.floor((x + r) / TILE), y0 = Math.floor((y - r) / TILE), y1 = Math.floor((y + r) / TILE);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) hitTile(tx, ty);
  }
  function hitTile(tx, ty) {
    const k = key(tx, ty);
    const to = G.torches.find(q => q.x === tx && q.y === ty);
    if (to) { if (!to.lit) { to.lit = true; emit(to.target ? { s: 'goal', fx: 'star', x: tx * TILE + 24, y: ty * TILE + 20, n: 20, txt: '🎯', col: '#fff' } : { s: 'torch', fx: 'fire', x: tx * TILE + 24, y: ty * TILE + 20, n: 18 }); } return true; }
    if (G.simon && G.simon.x === tx && G.simon.y === ty) { if (!G.simon.ok && simonIdle()) simonShow(); return true; }
    const sw = G.switches.find(q => q.x === tx && q.y === ty);
    if (sw) { if (sw.cd <= 0) { G.switches.forEach(q => q.cd = 0.6); G.redUp = !G.redUp; emit({ s: 'plate', fx: G.redUp ? 'hit' : 'gem', x: tx * TILE + 24, y: ty * TILE + 30, n: 10 }); } return true; }
    const lv = G.levers.find(q => q.x === tx && q.y === ty);
    if (lv) { if (!G.bridgeOn) { G.bridgeOn = true; emit({ s: 'gate', shake: 0.3, banner: '🌉' }); for (let y = 0; y < G.H; y++) for (let x = 0; x < G.W; x++) if (G.grid[y][x] === 'w') emit({ fx: 'dust', x: x * TILE + 24, y: y * TILE + 40, n: 4 }); } return true; }
    if (G.digs && G.digs.has(k)) {
      if ((G.crackCd && G.crackCd[k] || 0) > G.time) return true;
      (G.crackCd = G.crackCd || {})[k] = G.time + 0.2;
      const hp = G.digs.get(k) - 1, cx = tx * TILE + 24, cy = ty * TILE + 36;
      if (hp > 0) { G.digs.set(k, hp); emit({ s: 'bush', fx: 'dust', x: cx, y: cy, n: 10 }); }
      else { G.digs.delete(k); const it = addItem('bone', cx, cy); it.hx = cx; it.hy = cy; emit({ s: 'free', fx: 'star', x: cx, y: cy, n: 18 }); }
      return true;
    }
    if (G.cracks.has(k)) {
      // Riss-Stein: 3 Treffer, dahinter ein Geheimversteck
      if ((G.crackCd && G.crackCd[k] || 0) > G.time) return true;
      (G.crackCd = G.crackCd || {})[k] = G.time + 0.2;
      const hp = G.cracks.get(k) - 1, cx = tx * TILE + 24, cy = ty * TILE + 30;
      if (hp > 0) { G.cracks.set(k, hp); emit({ s: 'cage', fx: 'dust', x: cx, y: cy, n: 8 }); }
      else { G.cracks.delete(k); emit({ s: 'gate', fx: 'dust', x: cx, y: cy, n: 24, shake: 0.2 }); emit({ fx: 'star', x: cx, y: cy, n: 12 }); }
      return true;
    }
    if (G.bushes.has(k)) {
      G.bushes.delete(k);
      const cx = tx * TILE + 24, cy = ty * TILE + 40;
      emit({ s: 'bush', fx: 'leaf', x: cx, y: cy, n: 14 });
      if (G.kidBush && G.kidBush.has(k)) { G.kidBush.delete(k); addItem('kid', cx, cy); emit({ s: 'pop', fx: 'heart', x: cx, y: cy, n: 10 }); return true; }
      const r = Math.random();
      if (r < 0.35) addItem('coin', cx, cy); else if (r < 0.45) addItem('heart', cx, cy);
      return true;
    }
    const c = G.cages.get(k);
    if (c && !c.hitCd) {
      c.hp--; c.hitCd = 0.25;
      const cx = tx * TILE + 24, cy = ty * TILE + 40;
      emit({ s: 'cage', fx: 'metal', x: cx, y: cy, n: 8 });
      if (c.hp <= 0) {
        G.cages.delete(k);
        emit({ s: 'free', fx: 'star', x: cx, y: cy, n: 25, txt: '♥', col: '#ff6fa8', alb: 'baby', ab: c.animal, bars: 1 });
        for (let i = 0; i < 5; i++) addItem('coin', cx + U.rand(-30, 30), cy + U.rand(-20, 20));
        const pn = G.players.filter(q => q.here && !q.down).sort((a, b) => U.dist(a.x, a.y, cx, cy) - U.dist(b.x, b.y, cx, cy))[0];
        addBaby(pn ? pn.idx : 0, c.animal);
      }
      return true;
    }
    return false;
  }
  // Die Baby-Dinos helfen mit: ab und zu springt eins einen nahen Roboter an (je mehr Babys, desto öfter)
  function updateBabyHelp(dt) {
    if (G.babyHits && G.babyHits.length) G.babyHits = G.babyHits.filter(h => { if (G.time < h.at) return true; if (G.enemies.includes(h.e) && !h.e.dead) { h.e.hurt = 0; damageEnemy(h.e, 1, h.p.x, h.p.y, h.p); } return false; });
    const n = G.babies || 0; if (!n) return;
    G.players.forEach((p, i) => {
      chainFix(); const mine = G.chain[i].length;
      if (!mine || !p.here || p.down) return;
      p.babyT = (p.babyT == null ? 2 : p.babyT) - dt;
      if (p.babyT > 0) return;
      let best = null, bd = 230;
      for (const e of G.enemies) { if (e.dead || e.hp <= 0 || ENEMY_DEF[e.type].inv || (e.z || 0) > 30) continue; const d = U.dist(p.x, p.y, e.x, e.y); if (d < bd) { bd = d; best = e; } }
      if (!best) { p.babyT = 0.4; return; }
      p.babyT = Math.max(1.1, 4.5 - mine * 0.12);
      emit({ bh: [Math.round(p.x - p.fx * 30), Math.round(p.y), Math.round(best.x), Math.round(best.y), mine % 3 === 1 ? 1 : 0], s: 'hop' });
      (G.babyHits = G.babyHits || []).push({ e: best, p, at: G.time + 0.28 });
    });
  }
  function damageEnemy(e, dmg, fromX, fromY, p) {
    if (e.hurt > 0.05 || e.hp <= 0) return;
    if (e.type === 'sandwurm' && e.state !== 'up') return; // nur wenn er aufgetaucht ist
    p = p || { x: fromX, y: fromY };
    if (ENEMY_DEF[e.type].inv) {
      // unverwundbar: Riesen-Robo bleibt kurz benommen stehen, Torwart wackelt nur
      e.hurt = 0.2; emit({ s: 'cage', fx: 'metal', x: e.x, y: e.y - 20, n: 6 });
      if (e.type === 'riese' && !(e.stunCd > G.time)) { e.stunT = G.time + 0.8; e.stunCd = G.time + 2.5; }
      return;
    }
    if ((e.type === 'frostbot' || e.type === 'kaiser') && e.state === 'stun') dmg *= 2;
    if (e.type === 'schildbot') {
      const [ax, ay] = U.norm(fromX - e.x, fromY - e.y);
      if (ax * (e.dirx || e.fx || 1) + ay * (e.diry || 0) > 0.35) { e.hurt = 0.15; emit({ s: 'cage', fx: 'metal', x: e.x + (e.dirx || 0) * 20, y: e.y, n: 6 }); if (p && (!G.shieldHintT || G.time > G.shieldHintT)) { G.shieldHintT = G.time + 6; emit({ bub: 'shield', bp: p.idx, bt: 3 }); } return; }
    }
    e.hp -= dmg; e.hurt = 0.25;
    const [nx, ny] = U.norm(e.x - fromX, e.y - fromY);
    if (!ENEMY_DEF[e.type].boss) { e.kx = nx * 320; e.ky = ny * 320; }
    if (p.idx != null && !(p.ultT > 0)) p.ult = Math.min(1, (p.ult || 0) + (ENEMY_DEF[e.type].boss ? 0.05 : 0.09));
    emit({ s: 'hit', fx: 'hit', x: e.x, y: e.y - (e.z || 0), n: 10, ring: 1 });
    if (e.hp <= 0) killEnemy(e);
  }
  function killEnemy(e) {
    const d = ENEMY_DEF[e.type];
    e.dead = true;
    if (d.boss) {
      emit({ s: 'win', fx: 'star', x: e.x, y: e.y, n: 60, shake: 0.6, banner: '🏆 Gewonnen! 🏆', alb: 'boss', ab: e.type });
      G.bossDead = true; G.friendBoss = [e.type, Math.round(e.x), Math.round(e.y), +G.time.toFixed(1)];
      for (let i = 0; i < 12; i++) addItem('coin', e.x + U.rand(-80, 80), e.y + U.rand(-50, 50));
      G.enemies.forEach(o => { if (!o.dead) { o.dead = true; emit({ fx: 'pop', x: o.x, y: o.y, n: 10 }); } });
      G.portal = { x: Math.floor(e.homeX / TILE), y: Math.floor(e.homeY / TILE), open: true };
      return;
    }
    emit({ s: 'pop', fx: e.type === 'panzerbot' ? 'metal' : 'pop', x: e.x, y: e.y, n: 14 });
    if (e.type === 'dieb') {
      // der Dieb lässt seinen Stern fallen
      const free = isFree(e.x, e.y) ? [e.x, e.y] : [e.homeX, e.homeY];
      addItem('star', free[0], free[1]); emit({ s: 'star', fx: 'star', x: e.x, y: e.y, n: 30 });
      return;
    }
    if (Math.random() < d.gems) addItem('coin', e.x, e.y);
    else if (Math.random() < 0.15) addItem('heart', e.x, e.y);
  }
  // Reit-Dino: Absteigen, der Dino läuft zurück an seinen Platz
  function overVoid(p) { return p.rideKind === 'fly' && boxHits(p.x, p.y - 10, 13, 9, false); }
  function dismount(p) {
    if (!(p.ride > 0) && !p.rideHome) return;
    if (overVoid(p) && !p.down && p.here) { p.ride = Math.max(p.ride, 0.25); return; } // über Wasser/All erst an Land absteigen
    if (overVoid(p) && p.rideHome) { p.x = p.rideHome.x; p.y = p.rideHome.y; p.tp = (p.tp || 0) + 1; } // nie in der Leere landen
    p.ride = 0; p.rideCd = G.time + 2;
    if (p.rideHome) { addItem(p.rideKind === 'fly' ? 'fly' : 'ride', p.rideHome.x, p.rideHome.y); emit({ fx: 'dust', x: p.rideHome.x, y: p.rideHome.y, n: 10 }); p.rideHome = null; }
    emit({ s: 'bounce', fx: 'dust', x: p.x, y: p.y, n: 10 });
  }
  function hurtPlayer(p, fromX, fromY) {
    if (p.inv > 0 || p.down || !p.here) return;
    if (p.ride > 0) {
      if (overVoid(p)) { p.inv = 1.3; p.ride = Math.min(p.ride, 0.25); emit({ s: 'bounce' }); return; }
      // der Reit-Dino fängt den Treffer ab
      p.inv = 1.3; const [nx, ny] = U.norm(p.x - fromX, p.y - fromY); p.vx = nx * 300; p.vy = ny * 300;
      emit({ kb: p.idx, vx: p.vx, vy: p.vy, shake: 0.1 }); dismount(p); return;
    }
    p.hp--; p.inv = G.easy ? 2.2 : 1.3;
    dropCarry(p); dropHerd(p);
    const [nx, ny] = U.norm(p.x - fromX, p.y - fromY);
    p.vx = nx * 380; p.vy = ny * 380;
    emit({ s: 'hurt', fx: 'heart', x: p.x, y: p.y, n: 6, kb: p.idx, vx: p.vx, vy: p.vy, shake: 0.15 });
    if (p.hp <= 0) {
      p.down = true; p.rv = 0; p.downT = 0;
      const other = G.players[1 - p.idx];
      emit({ s: 'down', to: p.idx });
      if (other.here && !other.down) emit({ bub: 'help', bp: other.idx, bt: 4 });
    }
  }

  function updateEnemies(dt) {
    for (const e of G.enemies) {
      if (e.dead) continue;
      const d = ENEMY_DEF[e.type];
      e.t -= dt; e.hurt -= dt;
      if (e.kx || e.ky) { move(e, e.kx * dt, e.ky * dt, 12, d.flying); e.kx *= Math.pow(0.001, dt); e.ky *= Math.pow(0.001, dt); if (Math.abs(e.kx) + Math.abs(e.ky) < 10) e.kx = e.ky = 0; }
      let [tp, td] = nearestPlayer(e.x, e.y);
      if (e.wave && tp) td = Math.min(td, 250); // Wellen-Roboter wissen immer, wo es hingeht
      if (e.type === 'renner') { updateRacer(e, dt); continue; }
      if (e.type === 'blitzwolke') { updateBlitz(e, dt, tp); continue; }
      if (e.type === 'steingolem') updateStone(e, dt, tp);
      else if (e.type === 'kapitaen') updateCaptain(e, dt, tp);
      else if (e.type === 'sandwurm') updateWorm(e, dt, tp);
      else
      if (e.type === 'putzbot') updateCleaner(e, dt, d);
      else if (e.type === 'schrottbot' || e.type === 'krabbe' || e.type === 'piratbot' || e.type === 'skorpibot') {
        if (e.t <= 0) {
          if (tp && td < 320) { const [nx, ny] = U.norm(tp.x - e.x, tp.y - e.y); e.vx = nx * d.speed * 1.6; e.vy = ny * d.speed * 1.6; e.t = U.rand(0.7, 1.1); }
          else { const a = Math.random() * 6.28; e.vx = Math.cos(a) * d.speed * 0.6; e.vy = Math.sin(a) * d.speed * 0.6; e.t = U.rand(1, 2); }
        }
        const hop = (e.t % 0.6) < 0.35 ? 1 : 0.15;
        if (move(e, e.vx * hop * dt, e.vy * hop * dt, 13)) { e.vx *= -1; e.vy *= -1; }
        if (e.vx) e.fx = Math.sign(e.vx);
        if (e.type === 'krabbe') e.vy *= 0.85;
      } else if (e.type === 'drohne' || e.type === 'qualle' || e.type === 'papagei' || e.type === 'geier') {
        if (tp && td < 360) { const [nx, ny] = U.norm(tp.x - e.x + Math.sin(G.time * 3 + e.id) * 60, tp.y - e.y); e.vx = U.lerp(e.vx, nx * d.speed, dt * 2); e.vy = U.lerp(e.vy, ny * d.speed, dt * 2); }
        else { e.vx = Math.sin(G.time + e.id) * 40; e.vy = Math.cos(G.time * 0.7 + e.id) * 40; }
        move(e, e.vx * dt, e.vy * dt, 10, true);
      } else if (e.type === 'ufo') {
        if (tp && td < 380) { const [nx, ny] = U.norm(tp.x - e.x + Math.cos(G.time * 2 + e.id) * 120, tp.y - e.y + Math.sin(G.time * 2 + e.id) * 90); e.vx = U.lerp(e.vx, nx * d.speed, dt * 2); e.vy = U.lerp(e.vy, ny * d.speed, dt * 2); }
        else { e.vx = Math.sin(G.time * 0.8 + e.id) * 50; e.vy = Math.cos(G.time * 0.6 + e.id) * 40; }
        move(e, e.vx * dt, e.vy * dt, 10, true);
        if (e.t <= 0) { e.t = U.rand(2, 3); if (tp && td < 340) { const [nx, ny] = U.norm(tp.x - e.x, tp.y - e.y); enemyShot(e.x, e.y - 30, nx * 170, ny * 170, 'plasma'); emit({ s: 'shoot' }); } }
      } else if (e.type === 'panzerbot') {
        if (e.state === 'idle') {
          if (e.t <= 0) { const a = Math.random() * 6.28; e.vx = Math.cos(a) * d.speed; e.vy = Math.sin(a) * d.speed; e.t = U.rand(1, 2); }
          if (move(e, e.vx * dt, e.vy * dt, 16)) { e.vx *= -1; e.vy *= -1; }
          if (tp && td < 280 && e.t < 0.8) { e.state = 'aim'; e.t = 0.7; const n = U.norm(tp.x - e.x, tp.y - e.y); e.vx = n[0]; e.vy = n[1]; emit({ s: 'click' }); }
        } else if (e.state === 'aim') { if (e.t <= 0) { e.state = 'charge'; e.t = 0.9; } }
        else if (e.state === 'charge') {
          if (move(e, e.vx * 380 * dt, e.vy * 380 * dt, 16) || e.t <= 0) { e.state = 'idle'; e.t = 1.2; e.vx = e.vy = 0; emit({ s: 'bounce', fx: 'dust', x: e.x, y: e.y, n: 6 }); }
        }
        if (e.vx) e.fx = Math.sign(e.vx);
      } else if (e.type === 'kanone') {
        if (tp && td < 400) { e.fx = Math.sign(tp.x - e.x) || 1; if (e.t <= 0) { e.t = U.rand(2, 2.8); e.state = 'spit'; e.st = 0.5; } }
        if (e.state === 'spit') { e.st -= dt; if (e.st <= 0) { e.state = 'idle'; if (tp) { const [nx, ny] = U.norm(tp.x - e.x, tp.y - e.y); enemyShot(e.x + nx * 20, e.y - 16, nx * 190, ny * 190, G.level.world === 'eis' ? 'schnee' : 'efeuer'); emit({ s: G.level.world === 'eis' ? 'shoot' : 'fire' }); } } }
      } else if (e.type === 'bombenbot') {
        if (e.state === 'arm') {
          if (e.t <= 0) {
            e.dead = true;
            emit({ s: 'boss', fx: 'fire', x: e.x, y: e.y, n: 30, shake: 0.3 });
            for (const p of G.players) if (U.dist(p.x, p.y, e.x, e.y) < 85) hurtPlayer(p, e.x, e.y);
            if (G.guard && G.wave && G.guard.hp > 0 && U.dist(G.guard.x, G.guard.y, e.x, e.y) < 95) hurtGuard(e);
            for (const o of G.enemies) if (o !== e && !o.dead && U.dist(o.x, o.y, e.x, e.y) < 85 && !ENEMY_DEF[o.type].boss) { o.hurt = 0; damageEnemy(o, 3, e.x, e.y, null); }
            for (let ty = Math.floor(e.y / TILE) - 1; ty <= Math.floor(e.y / TILE) + 1; ty++) for (let tx = Math.floor(e.x / TILE) - 1; tx <= Math.floor(e.x / TILE) + 1; tx++) { const k = key(tx, ty); if (G.bushes.has(k) || G.cracks.has(k)) hitTile(tx, ty); }
          }
        } else if (tp && td < 320) {
          const [nx, ny] = U.norm(tp.x - e.x, tp.y - e.y); move(e, nx * d.speed * dt, ny * d.speed * dt, 12); e.fx = Math.sign(nx) || e.fx;
          if (td < 55) { e.state = 'arm'; e.t = 0.9; emit({ s: 'click' }); }
        }
      } else if (e.type === 'schildbot') {
        if (tp && td < 340) {
          const [nx, ny] = U.norm(tp.x - e.x, tp.y - e.y); e.dirx = U.lerp(e.dirx || 1, nx, dt * 3); e.diry = U.lerp(e.diry || 0, ny, dt * 3);
          const n = U.norm(e.dirx, e.diry); e.dirx = n[0]; e.diry = n[1]; e.fx = Math.sign(e.dirx) || e.fx;
          if (td > 50) move(e, e.dirx * d.speed * dt, e.diry * d.speed * dt, 14);
        }
      } else if (e.type === 'dieb') updateThief(e, dt, d);
      else if (e.type === 'torwart') updateKeeper(e, dt, d);
      else if (e.type === 'riese') updateGiant(e, dt, d);
      else if (e.type === 'megabot') updateBoss(e, dt, tp);
      else if (e.type === 'lavarex') updateGolem(e, dt, tp);
      else if (e.type === 'ufoboss') updateUfoBoss(e, dt, tp);
      else if (e.type === 'krake') updateKrake(e, dt, tp);
      else if (e.type === 'frostbot') updateFrost(e, dt, tp);
      else if (e.type === 'kaiser') updateKaiser(e, dt, tp);
      // Berührung tut weh
      if (d.coward) continue;
      if (G.guard && G.wave && G.guard.hp > 0 && !(e.gcd > G.time) && U.dist(G.guard.x, G.guard.y - 10, e.x, e.y - 10) < e.r + 30 && (e.z || 0) < 25) hurtGuard(e);
      if (!((e.type === 'frostbot' || e.type === 'kaiser') && e.state === 'stun') && e.type !== 'renner' && e.type !== 'blitzwolke' && !(e.type === 'sandwurm' && e.state !== 'up')) for (const p of G.players) if (!p.down && p.here && U.dist(p.x, p.y - 10, e.x, e.y - 10) < e.r + 10 && (e.z || 0) < 25) { if (p.ride > 0 && !ENEMY_DEF[e.type].boss && !d.inv) damageEnemy(e, 1, p.x, p.y, p); else { const hp0 = p.hp; hurtPlayer(p, e.x, e.y); if (e.type === 'riese' && p.hp < hp0) e.stunT = G.time + 1.6; } }
    }
    G.enemies = G.enemies.filter(e => !e.dead);
  }
  function updateBoss(e, dt, tp) {
    if (!e.rage && e.hp <= e.maxHp / 2) { e.rage = true; emit({ s: 'boss', shake: 0.4, fx: 'fire', x: e.x, y: e.y - 60, n: 30 }); }
    if (e.state === 'idle') {
      if (e.t <= 0) {
        if (!e.met) { e.met = true; emit({ s: 'boss', shake: 0.5 }); }
        const target = tp || G.players[0];
        e.state = 'jump'; e.jt = 0; e.jd = e.rage ? 0.85 : 1.1;
        e.sx = e.x; e.sy = e.y;
        e.ex = U.clamp(target.x + U.rand(-40, 40), 3 * TILE, (G.W - 3) * TILE); e.ey = U.clamp(target.y + U.rand(-30, 30), 4 * TILE, (G.H - 2) * TILE);
        e.fx = Math.sign(e.ex - e.x) || 1;
      }
    } else if (e.state === 'jump') {
      e.jt += dt; const k = Math.min(1, e.jt / e.jd);
      e.x = U.lerp(e.sx, e.ex, k); e.y = U.lerp(e.sy, e.ey, k); e.z = Math.sin(k * Math.PI) * 140;
      if (k >= 1) {
        e.z = 0; e.state = 'roar'; e.t = e.rage ? 0.8 : 1.3;
        emit({ s: 'boss', fx: 'dust', x: e.x, y: e.y, n: 20, shake: 0.35 });
        for (const p of G.players) if (U.dist(p.x, p.y, e.x, e.y) < 110) hurtPlayer(p, e.x, e.y);
        const small = G.enemies.filter(o => o.type === 'schrottbot' && !o.dead).length;
        if (small < (e.rage ? 6 : 4)) for (let i = 0; i < (e.rage ? 2 : 1); i++) {
          const s = addEnemy('schrottbot', e.x + U.rand(-70, 70), e.y + U.rand(10, 40));
          if (boxHits(s.x, s.y - 10, 13, 9)) { s.x = e.x; s.y = e.y + 20; if (boxHits(s.x, s.y - 10, 13, 9)) s.dead = true; }
          s.kx = U.rand(-200, 200); s.ky = U.rand(50, 200);
        }
      }
    } else if (e.state === 'roar') { if (e.t <= 0) { e.state = 'idle'; e.t = e.rage ? 0.5 : 1.0; } }
  }

  function enemyShot(x, y, vx, vy, kind = 'efeuer') { G.shots.push({ id: G.nextId++, kind, x, y, vx, vy, t: 3.5, owner: -1 }); }
  // Boss 5: Ufo-Kapitän schwebt hinterher, feuert Plasma-Ringe und gezielte Dreier-Salven, ruft später kleine Ufos
  // Wolken-Rennen: der Renn-Robo fliegt den kürzesten Weg zum Ziel-Portal
  function racePath(x, y) {
    const sx = Math.floor(x / TILE), sy = Math.floor((y - 10) / TILE), gx = G.portal.x, gy = G.portal.y;
    const prev = new Map([[key(sx, sy), -1]]), q = [[sx, sy]];
    while (q.length) { const [cx, cy] = q.shift(); if (cx === gx && cy === gy) break;
      for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]]) { if (nx < 0 || ny < 0 || nx >= G.W || ny >= G.H || prev.has(key(nx, ny))) continue; const ch = G.grid[ny][nx]; if (ch === '#' || ch === 'R') continue; prev.set(key(nx, ny), key(cx, cy)); q.push([nx, ny]); } }
    const path = []; let k = key(gx, gy); if (!prev.has(k)) return [];
    while (k !== -1) { path.unshift([(k % 1000) * TILE + 24, Math.floor(k / 1000) * TILE + 34]); k = prev.get(k); }
    return path;
  }
  function updateRacer(e, dt) {
    e.z = 0;
    if (G.goalDone) { e.state = 'idle'; return; }
    if (e.state === 'wait') {
      const left = Math.ceil(e.t); if (left !== e.cd && left <= 3 && left >= 1) { e.cd = left; emit({ banner: ['', '1', '2', '3'][left], s: 'click' }); }
      if (e.t <= 0) { e.state = 'walk'; e.i = 0; emit({ banner: '🏁 LOS! 🏁', s: 'portal' }); }
      return;
    }
    const pt = e.path && e.path[e.i];
    if (!pt) {
      // der Robo war schneller: nochmal!
      emit({ banner: '🤖 🏁', sub: '↺', s: 'buzz' });
      e.x = G.racerHome.x; e.y = G.racerHome.y; e.state = 'wait'; e.t = 4; e.cd = 9;
      G.players.forEach((p, i) => { const sp = G.spawns[i] || G.spawns[0]; p.x = p.tx = sp.x; p.y = p.ty = sp.y; p.tp++; p.jump = null; p.jz = 0; });
      return;
    }
    const sp = (G.level.raceSpeed || 150) * (G.easy ? 0.8 : 1), [nx, ny] = U.norm(pt[0] - e.x, pt[1] - e.y), dd = U.dist(e.x, e.y, pt[0], pt[1]);
    if (dd < sp * dt) { e.x = pt[0]; e.y = pt[1]; e.i++; } else { e.x += nx * sp * dt; e.y += ny * sp * dt; }
    if (Math.abs(nx) > 0.3) e.fx = Math.sign(nx);
  }
  // Boss: Blitz-Wolke – schwebt heran und lässt Blitze einschlagen (gelber Kreis = gleich kracht's, weglaufen!)
  function updateBlitz(e, dt, tp) {
    e.z = 0;
    if (!e.rage && e.hp <= e.maxHp / 2) { e.rage = true; emit({ s: 'boss', shake: 0.5, fx: 'star', x: e.x, y: e.y - 80, n: 40 }); }
    if (!e.met) { e.met = true; e.state = 'walk'; e.t = 2.5; emit({ s: 'boss', shake: 0.5 }); }
    if (tp) { const [nx, ny] = U.norm(tp.x - e.x + Math.sin(G.time * 0.8) * 160, tp.y + 60 - e.y); move(e, nx * (e.rage ? 70 : 50) * dt, ny * (e.rage ? 70 : 50) * dt, 30, true); if (Math.abs(nx) > 0.2) e.fx = Math.sign(nx); }
    if (e.state === 'walk' && e.t <= 0) { e.state = 'charge'; e.t = 0.7; emit({ s: 'click' }); }
    else if (e.state === 'charge' && e.t <= 0) {
      const targets = G.players.filter(p => p.here && !p.down).map(p => [p.x, p.y]);
      if (e.rage) for (let i = 0; i < 2; i++) targets.push([e.x + U.rand(-220, 220), e.y + U.rand(-120, 160)]);
      for (const [x, y] of targets) emit({ strike: [Math.round(x), Math.round(y)] });
      e.state = 'walk'; e.t = e.rage ? 2.2 : 3;
      if (e.rage && G.enemies.filter(o => o.type === 'drohne' && !o.dead).length < 3 && Math.random() < 0.5) addEnemy('drohne', e.x + U.rand(-60, 60), e.y);
    }
  }
  // Tempel: Steinköpfe rollen regelmäßig Steinkugeln durch die Gänge (Mund leuchtet vorher)
  const ROLL_P = 3.4;
  function rollerPhase(r) { return (G.time + r.ph) % ROLL_P; }
  function updateRollers(dt) {
    for (const r of G.rollers) {
      const ph = rollerPhase(r);
      if (ph < r.last) {
        const dx = r.d === '(' ? 1 : r.d === ')' ? -1 : 0, dy = r.d === '!' ? 1 : 0;
        enemyShot(r.x * TILE + 24 + dx * 30, r.y * TILE + 12 + dy * 34, dx * 210, dy * 210, 'stein'); G.shots[G.shots.length - 1].t = 9;
        if (G.players.some(p => p.here && U.dist(p.x, p.y, r.x * TILE, r.y * TILE) < 500)) emit({ s: 'bounce' });
      }
      r.last = ph;
    }
  }
  // Boss: Robo-Piratenkapitän – Kanonen-Salven, Säbel-Sprung, ruft Robo-Piraten
  function updateCaptain(e, dt, tp) {
    if (!e.rage && e.hp <= e.maxHp / 2) { e.rage = true; emit({ s: 'boss', shake: 0.5, fx: 'metal', x: e.x, y: e.y - 60, n: 40, banner: '🏴‍☠️' }); }
    if (!e.met) { e.met = true; e.state = 'walk'; e.t = 2.5; e.n = 0; emit({ s: 'boss', shake: 0.5 }); }
    if (e.state === 'walk') {
      if (tp) { const [nx, ny] = U.norm(tp.x - e.x + Math.sin(G.time * 0.9) * 120, tp.y - e.y); move(e, nx * (e.rage ? 80 : 55) * dt, ny * (e.rage ? 80 : 55) * dt, 30); if (Math.abs(nx) > 0.2) e.fx = Math.sign(nx); }
      if (e.t <= 0) { e.state = 'charge'; e.t = 0.8; emit({ s: 'click' }); }
    } else if (e.state === 'jump') {
      // Säbel-Sprung: hoch in die Luft, landet beim Helden, Wellen-Stoß
      e.jt += dt; const k = Math.min(1, e.jt / e.jd);
      e.x = U.lerp(e.sx, e.ex, k); e.y = U.lerp(e.sy, e.ey, k); e.z = Math.sin(k * Math.PI) * 150;
      if (k >= 1) {
        e.z = 0; e.state = 'walk'; e.t = e.rage ? 1.6 : 2.4;
        emit({ s: 'boss', fx: 'dust', x: e.x, y: e.y, n: 24, shake: 0.4 });
        for (const p of G.players) if (U.dist(p.x, p.y, e.x, e.y) < 100) hurtPlayer(p, e.x, e.y);
        if (e.rage && G.enemies.filter(o => o.type === 'papagei' && !o.dead).length < 3) { const s2 = addEnemy('papagei', e.x + U.rand(-80, 80), e.y - 40); if (boxHits(s2.x, s2.y - 10, 13, 9)) s2.dead = true; }
      }
    } else if (e.state === 'charge' && e.t <= 0) {
      e.n = (e.n || 0) + 1;
      if (e.n % 3 === 0 && tp) {
        e.state = 'jump'; e.jt = 0; e.jd = e.rage ? 0.9 : 1.15; e.sx = e.x; e.sy = e.y;
        e.ex = U.clamp(tp.x + U.rand(-30, 30), 3 * TILE, (G.W - 3) * TILE); e.ey = U.clamp(tp.y + U.rand(-20, 20), 3 * TILE, (G.H - 2) * TILE);
        e.fx = Math.sign(e.ex - e.x) || 1; emit({ s: 'bounce' }); return;
      }
      if (e.n % 3 === 1 && tp) {
        const [nx, ny] = U.norm(tp.x - e.x, tp.y - (e.y - 40));
        for (const a of e.rage ? [-0.4, -0.2, 0, 0.2, 0.4] : [-0.25, 0, 0.25]) { const ca = Math.cos(a), sa = Math.sin(a); enemyShot(e.x + e.fx * 40, e.y - 40, (nx * ca - ny * sa) * 210, (nx * sa + ny * ca) * 210, 'kugel'); }
        emit({ s: 'boss', fx: 'dust', x: e.x + e.fx * 50, y: e.y - 40, n: 16, shake: 0.3 });
      } else {
        const n = e.rage ? 12 : 8, off = Math.random() * 6.28;
        for (let i = 0; i < n; i++) { const a = off + i * Math.PI * 2 / n; enemyShot(e.x + Math.cos(a) * 44, e.y - 30 + Math.sin(a) * 26, Math.cos(a) * 160, Math.sin(a) * 160, 'kugel'); }
        emit({ s: 'shoot', fx: 'metal', x: e.x, y: e.y - 30, n: 14, shake: 0.2 });
      }
      e.state = 'walk'; e.t = e.rage ? 1.9 : 2.7;
      if (e.rage && G.enemies.filter(o => o.type === 'piratbot' && !o.dead).length < 3 && Math.random() < 0.5) { const s2 = addEnemy('piratbot', e.x + U.rand(-120, 120), e.y + U.rand(40, 90)); if (boxHits(s2.x, s2.y - 10, 13, 9)) s2.dead = true; }
    }
  }
  // Boss: Robo-Sandwurm – wühlt unter dem Sand (Hügel wandert zum Helden), springt heraus, ist dann kurz verwundbar
  function updateWorm(e, dt, tp) {
    if (!e.rage && e.hp <= e.maxHp / 2) { e.rage = true; emit({ s: 'boss', shake: 0.5, fx: 'dust', x: e.x, y: e.y - 60, n: 40 }); }
    if (!e.met) { e.met = true; e.state = 'under'; e.t = 2.5; emit({ s: 'boss', shake: 0.4 }); }
    if (e.state === 'under') {
      if (tp) { const [nx, ny] = U.norm(tp.x - e.x, tp.y - e.y); const sp = e.rage ? 150 : 115; move(e, nx * sp * dt, ny * sp * dt, 20, true); if (Math.abs(nx) > 0.2) e.fx = Math.sign(nx); }
      if (e.t <= 0) { e.state = 'rise'; e.t = 0.7; emit({ s: 'click', shake: 0.2 }); }
    } else if (e.state === 'rise' && e.t <= 0) {
      e.state = 'up'; e.t = e.rage ? 2.6 : 3.2;
      emit({ s: 'boss', fx: 'dust', x: e.x, y: e.y, n: 30, shake: 0.5 });
      for (const p of G.players) if (U.dist(p.x, p.y, e.x, e.y) < 80) hurtPlayer(p, e.x, e.y);
      const n = e.rage ? 10 : 6, off = Math.random() * 6.28;
      for (let i = 0; i < n; i++) { const a = off + i * Math.PI * 2 / n; enemyShot(e.x + Math.cos(a) * 40, e.y - 20 + Math.sin(a) * 24, Math.cos(a) * 170, Math.sin(a) * 170, 'stein'); G.shots[G.shots.length - 1].t = 4; }
      if (e.rage && G.enemies.filter(o => o.type === 'skorpibot' && !o.dead).length < 3) { const s2 = addEnemy('skorpibot', e.x + U.rand(-100, 100), e.y + U.rand(30, 70)); if (boxHits(s2.x, s2.y - 10, 13, 9)) s2.dead = true; }
    } else if (e.state === 'up' && e.t <= 0) { e.state = 'dive'; e.t = 0.6; emit({ fx: 'dust', x: e.x, y: e.y, n: 16 }); }
    else if (e.state === 'dive' && e.t <= 0) { e.state = 'under'; e.t = e.rage ? 2.2 : 3; }
  }
  function updateStone(e, dt, tp) {
    if (!e.rage && e.hp <= e.maxHp / 2) { e.rage = true; emit({ s: 'boss', shake: 0.5, fx: 'dust', x: e.x, y: e.y - 60, n: 40 }); }
    if (!e.met) { e.met = true; e.state = 'walk'; e.t = 2.5; emit({ s: 'boss', shake: 0.5 }); }
    if (e.state === 'walk') {
      if (tp) { const [nx, ny] = U.norm(tp.x - e.x, tp.y - e.y); move(e, nx * (e.rage ? 70 : 48) * dt, ny * (e.rage ? 70 : 48) * dt, 30); e.fx = Math.sign(nx) || e.fx; }
      if (e.t <= 0) { e.state = 'charge'; e.t = 0.9; emit({ s: 'click' }); }
    } else if (e.state === 'charge' && e.t <= 0) {
      // Stampfen: Steinkugeln rollen in alle Richtungen
      const n = e.rage ? 8 : 4, off = e.rage ? 0 : (Math.random() < 0.5 ? 0 : Math.PI / 4);
      for (let i = 0; i < n; i++) { const a = off + i * Math.PI * 2 / n; enemyShot(e.x + Math.cos(a) * 50, e.y - 14 + Math.sin(a) * 30, Math.cos(a) * 190, Math.sin(a) * 190, 'stein'); G.shots[G.shots.length - 1].t = 6; }
      emit({ s: 'boss', fx: 'dust', x: e.x, y: e.y, n: 30, shake: 0.5 });
      e.state = 'walk'; e.t = e.rage ? 2 : 2.8;
      if (e.rage && G.enemies.filter(o => o.type === 'schrottbot' && !o.dead).length < 3 && Math.random() < 0.5) { const s2 = addEnemy('schrottbot', e.x + U.rand(-120, 120), e.y + U.rand(40, 90)); if (boxHits(s2.x, s2.y - 10, 13, 9)) s2.dead = true; }
    }
  }
  function updateStrikes(dt) {
    for (const s of G.strikes) {
      s.t += dt;
      if (!s.hit && s.t >= s.warn) { s.hit = true; if (G.role !== 'client') { emit({ s: 'boss', shake: 0.25 }); for (const p of G.players) if (p.here && !p.down && Math.abs(p.x - s.x) < 46 && Math.abs(p.y - s.y) < 26) hurtPlayer(p, s.x, s.y - 30); } }
    }
    G.strikes = G.strikes.filter(s => s.t < s.warn + 0.4);
  }
  function updateUfoBoss(e, dt, tp) {
    if (!e.rage && e.hp <= e.maxHp / 2) { e.rage = true; emit({ s: 'boss', shake: 0.5, fx: 'star', x: e.x, y: e.y - 70, n: 40 }); }
    if (e.state === 'idle' || e.state === 'walk') {
      if (!e.met) { e.met = true; e.state = 'walk'; e.t = 2; e.n = 0; emit({ s: 'boss', shake: 0.5 }); }
      if (tp) { const [nx, ny] = U.norm(tp.x - e.x + Math.sin(G.time) * 140, tp.y - e.y); move(e, nx * (e.rage ? 85 : 60) * dt, ny * (e.rage ? 85 : 60) * dt, 30); e.fx = Math.sign(nx) || e.fx; }
      if (e.t <= 0) { e.state = 'charge'; e.t = 0.9; emit({ s: 'click' }); }
    } else if (e.state === 'charge') {
      if (e.t <= 0) {
        e.n = (e.n || 0) + 1;
        if (e.n % 2 && tp) {
          const [nx, ny] = U.norm(tp.x - e.x, tp.y - (e.y - 50));
          for (const a of [-0.28, 0, 0.28]) { const ca = Math.cos(a), sa = Math.sin(a); enemyShot(e.x, e.y - 50, (nx * ca - ny * sa) * 200, (nx * sa + ny * ca) * 200, 'plasma'); }
        } else {
          const n = e.rage ? 14 : 10, off = Math.random() * 6.28;
          for (let i = 0; i < n; i++) { const a = off + i * Math.PI * 2 / n; enemyShot(e.x + Math.cos(a) * 50, e.y - 50 + Math.sin(a) * 20, Math.cos(a) * 160, Math.sin(a) * 160, 'plasma'); }
        }
        emit({ s: 'shoot', fx: 'star', x: e.x, y: e.y - 50, n: 12, shake: 0.2 });
        e.state = 'walk'; e.t = e.rage ? 1.7 : 2.5;
        if (e.rage && G.enemies.filter(o => o.type === 'ufo' && !o.dead).length < 3 && Math.random() < 0.5) addEnemy('ufo', e.x + U.rand(-80, 80), e.y - 20);
      }
    }
  }
  function updateGolem(e, dt, tp) {
    if (!e.rage && e.hp <= e.maxHp / 2) { e.rage = true; emit({ s: 'boss', shake: 0.5, fx: 'fire', x: e.x, y: e.y - 60, n: 40 }); }
    if (e.state === 'idle' || e.state === 'walk') {
      if (!e.met) { e.met = true; e.state = 'walk'; e.t = 2; emit({ s: 'boss', shake: 0.5 }); }
      if (tp) { const [nx, ny] = U.norm(tp.x - e.x, tp.y - e.y); move(e, nx * (e.rage ? 80 : 55) * dt, ny * (e.rage ? 80 : 55) * dt, 30); e.fx = Math.sign(nx) || e.fx; }
      if (e.t <= 0) { e.state = 'charge'; e.t = 0.9; emit({ s: 'click' }); }
    } else if (e.state === 'charge') {
      if (e.t <= 0) {
        const n = e.rage ? 14 : 10, off = Math.random() * 6.28;
        for (let i = 0; i < n; i++) { const a = off + i * Math.PI * 2 / n; enemyShot(e.x + Math.cos(a) * 40, e.y - 40 + Math.sin(a) * 30, Math.cos(a) * 170, Math.sin(a) * 170); }
        emit({ s: 'boss', fx: 'fire', x: e.x, y: e.y - 30, n: 25, shake: 0.3 });
        e.state = 'walk'; e.t = e.rage ? 1.8 : 2.6;
        if (e.rage && G.enemies.filter(o => o.type === 'kanone' && !o.dead).length < 2 && Math.random() < 0.5) { const s2 = addEnemy('kanone', e.x + U.rand(-120, 120), e.y + U.rand(40, 90)); if (boxHits(s2.x, s2.y - 10, 13, 9)) s2.dead = true; }
      }
    }
  }
  // Boss 3: Mammut-Bot rast über das Eis, kracht gegen die Wand und ist dann kurz benommen
  function updateFrost(e, dt, tp) {
    if (!e.rage && e.hp <= e.maxHp / 2) { e.rage = true; emit({ s: 'boss', shake: 0.5 }); }
    if (e.state === 'idle') {
      if (!e.met) { e.met = true; e.t = 1.5; emit({ s: 'boss', shake: 0.5 }); }
      if (e.t <= 0 && tp) { e.state = 'aim'; e.t = e.rage ? 0.6 : 0.9; const n = U.norm(tp.x - e.x, tp.y - e.y); e.vx = n[0]; e.vy = n[1]; e.fx = Math.sign(n[0]) || e.fx; emit({ s: 'click' }); }
    } else if (e.state === 'aim') { if (e.t <= 0) { e.state = 'charge'; e.t = 2.5; } }
    else if (e.state === 'charge') {
      const sp = e.rage ? 470 : 400;
      if (move(e, e.vx * sp * dt, e.vy * sp * dt, 34) || e.t <= 0) {
        e.state = 'stun'; e.t = e.rage ? 2.0 : 2.6;
        emit({ s: 'boss', fx: 'dust', x: e.x, y: e.y, n: 25, shake: 0.4 });
        for (let i = 0; i < (e.rage ? 6 : 4); i++) enemyShot(U.clamp(e.x + U.rand(-300, 300), 80, G.W * TILE - 80), Math.max(60, e.y - 420), 0, U.rand(240, 330), 'zapfen');
        if (e.rage && G.enemies.filter(o => o.type === 'drohne' && !o.dead).length < 3) addEnemy('drohne', e.x, e.y - 40);
      }
    } else if (e.state === 'stun') { if (e.t <= 0) { e.state = 'idle'; e.t = e.rage ? 0.6 : 1.0; } }
  }
  // Endboss Robo-Kaiser: 3 Phasen (Kugel-Ringe, Rammen, Springen)
  function updateKaiser(e, dt, tp) {
    const ph = e.hp > e.maxHp * 0.66 ? 1 : e.hp > e.maxHp * 0.33 ? 2 : 3;
    if (ph !== e.phase) { if (e.phase) { emit({ s: 'boss', shake: 0.6, fx: 'team', x: e.x, y: e.y - 60, n: 40 }); e.state = 'idle'; e.t = 1.2; e.z = 0; } e.phase = ph; e.rage = ph === 3; }
    if (!e.met) { e.met = true; e.t = 1.5; e.state = 'idle'; emit({ s: 'boss', shake: 0.6 }); }
    if (ph === 1) updateGolem(e, dt, tp);
    else if (ph === 2) { if (e.state === 'walk' || e.state === 'charge' && e.vx === undefined) e.state = 'idle'; updateFrost(e, dt, tp); }
    else { if (!['idle', 'jump', 'roar'].includes(e.state)) { e.state = 'idle'; e.t = 0.8; } updateBoss(e, dt, tp); }
  }

  // ---------- Neue Gegner ----------
  // Dieb-Bot: rennt mit einem Stern weg, muss zwischendurch verschnaufen (dann kann man ihn fangen)
  function updateThief(e, dt, d) {
    const [tp, td] = nearestPlayer(e.x, e.y, true);
    if (e.state === 'tired') { if (e.t <= 0) { e.state = 'run'; e.t = U.rand(3, 4.2); } return; }
    if (tp && td < 300) {
      if (e.state !== 'run') { e.state = 'run'; e.t = U.rand(3, 4.2); emit({ s: 'click' }); }
      if (e.t <= 0) { e.state = 'tired'; e.t = G.easy ? 2.4 : 1.7; return; }
      const sp = d.speed * (G.easy ? 0.8 : 1);
      let [nx, ny] = U.norm(e.x - tp.x, e.y - tp.y);
      // weg vom Helden; wenn eine Wand im Weg ist, zur Seite ausweichen
      if (e.dodge) { const r = e.dodge; [nx, ny] = [-ny * r, nx * r]; e.dodgeT -= dt; if (e.dodgeT <= 0) e.dodge = 0; }
      if (move(e, nx * sp * dt, ny * sp * dt, 12) && !e.dodge) { e.dodge = Math.random() < 0.5 ? 1 : -1; e.dodgeT = 0.5; }
      e.fx = Math.sign(nx) || e.fx;
    } else {
      e.state = 'idle';
      if (e.t <= 0) { const a = Math.random() * 6.28; e.vx = Math.cos(a) * 40; e.vy = Math.sin(a) * 40; e.t = U.rand(1, 2); }
      if (move(e, (e.vx || 0) * dt, (e.vy || 0) * dt, 12)) { e.vx = -(e.vx || 0); e.vy = -(e.vy || 0); }
      if (e.vx) e.fx = Math.sign(e.vx);
    }
  }
  // Robo-Torwart: läuft vor dem Tor hin und her und hält den Ball
  function updateKeeper(e, dt, d) {
    const b = G.ball; if (!b) return;
    if (!e.centered && G.goalTiles.length) { e.centered = true; const xs = G.goalTiles.map(q => q.x), ys = G.goalTiles.map(q => q.y); if (Math.max(...xs) - Math.min(...xs) >= Math.max(...ys) - Math.min(...ys)) e.homeX = G.goalTiles.reduce((a, q) => a + q.x * TILE + 24, 0) / G.goalTiles.length; }
    // nach einer Parade ist der Torwart kurz schwindelig – dann trifft der andere Held leicht!
    const dizzy = e.dizzy > G.time; e.state = dizzy ? 'dizzy' : 'idle';
    if (e.vert == null) { const xs = G.goalTiles.map(q => q.x), ys = G.goalTiles.map(q => q.y); e.vert = xs.length ? Math.max(...ys) - Math.min(...ys) > Math.max(...xs) - Math.min(...xs) : false; if (e.vert) e.homeY = G.goalTiles.reduce((a, q) => a + q.y * TILE + 44, 0) / G.goalTiles.length; }
    const sp = (dizzy ? 50 : d.speed * 0.5) * (G.easy ? 0.65 : 1); // etwas langsamer, damit Tore gut gelingen
    if (e.vert) {
      // Tor an der Seite: Torwart läuft hoch und runter
      const ty = dizzy ? e.homeY + Math.sin(G.time * 2.5) * 55 : U.clamp(b.y + 14, e.homeY - 40, e.homeY + 40);
      const dy = ty - e.y; e.y += U.clamp(dy, -sp * dt, sp * dt); e.x = e.homeX + Math.sin(G.time * 3) * 4; e.fx = -1;
    } else {
      const tx = dizzy ? e.homeX + Math.sin(G.time * 2.5) * 55 : U.clamp(b.x, e.homeX - 40, e.homeX + 40);
      const dx = tx - e.x; e.x += U.clamp(dx, -sp * dt, sp * dt); e.y = e.homeY + Math.sin(G.time * 3) * 4;
      if (Math.abs(dx) > 2) e.fx = Math.sign(dx);
    }
  }
  // Riesen-Robo: stapft den Helden hinterher (Flucht-Level). Geht durch alles außer Wänden.
  function giantPass(tx, ty) { if (tx < 0 || ty < 0 || tx >= G.W || ty >= G.H) return false; const ch = G.grid[ty][tx]; return ch !== '#' && ch !== 'R' && ch !== 'j' && ch !== 'm'; }
  function giantField() {
    const W = G.W, dist = new Int32Array(W * G.H).fill(1e9), q = [];
    for (const p of alivePlayers()) { const tx = Math.floor(p.x / TILE), ty = Math.floor((p.y - 10) / TILE); if (giantPass(tx, ty)) { dist[ty * W + tx] = 0; q.push(ty * W + tx); } }
    for (let i = 0; i < q.length; i++) {
      const c = q[i], x = c % W, y = (c / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, n = ny * W + nx; if (giantPass(nx, ny) && dist[n] > dist[c] + 1) { dist[n] = dist[c] + 1; q.push(n); } }
    }
    return dist;
  }
  function updateGiant(e, dt, d) {
    if (e.state === 'idle' || !e.state) { e.state = 'sleep'; e.t = 4.5; }
    if (e.state === 'sleep') { if (e.t <= 0) { e.state = 'walk'; emit({ s: 'boss', shake: 0.5, fx: 'metal', x: e.x, y: e.y - 60, n: 20 }); } return; }
    if (e.stunT > G.time) return;
    if (!G.gField || G.time > (G.gFieldT || 0)) { G.gField = giantField(); G.gFieldT = G.time + 0.35; }
    const [tp, td] = nearestPlayer(e.x, e.y, true); if (!tp) return;
    let sp = td > 560 ? 175 : td < 220 ? 92 : 118; if (G.easy) sp *= 0.85;
    let gx = tp.x, gy = tp.y - 10;
    if (td > 70) {
      const W = G.W, tx = Math.floor(e.x / TILE), ty = Math.floor((e.y - 10) / TILE), F = G.gField;
      let best = F[ty * W + tx], bx = tx, by = ty;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = tx + dx, ny = ty + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= G.H) continue; const v = F[ny * W + nx]; if (v < best) { best = v; bx = nx; by = ny; } }
      if (bx !== tx || by !== ty) { gx = bx * TILE + 24; gy = by * TILE + 24; }
    }
    const [nx, ny] = U.norm(gx - e.x, gy - (e.y - 10));
    e.x += nx * sp * dt; e.y += ny * sp * dt; if (Math.abs(nx) > 0.2) e.fx = Math.sign(nx);
    // Büsche und Riss-Steine walzt er platt
    const tx = Math.floor(e.x / TILE), ty = Math.floor((e.y - 10) / TILE);
    for (let yy = ty - 1; yy <= ty + 1; yy++) for (let xx = tx - 1; xx <= tx + 1; xx++) if (G.bushes.has(key(xx, yy))) hitTile(xx, yy);
    if ((e.stepT = (e.stepT || 0) - dt) <= 0) { e.stepT = 0.55; emit({ s: 'bounce', shake: 0.12, fx: 'dust', x: e.x, y: e.y, n: 4 }); }
  }

  // ---------- Malen, Baby-Herde, Putz-Bot, Robo-Krake ----------
  function updatePaint() {
    if (!G.paintN) return;
    for (const p of alivePlayers()) {
      const k = key(Math.floor(p.x / TILE), Math.floor((p.y - 6) / TILE));
      if (G.paint.get(k) === 0) { G.paint.set(k, p.idx + 1); if (Math.random() < 0.35) emit({ s: 'paint', fx: p.idx ? 'gem' : 'heart', x: (k % 1000) * TILE + 24, y: Math.floor(k / 1000) * TILE + 40, n: 5 }); }
    }
  }
  function paintedCount() { let n = 0; for (const v of G.paint.values()) if (v) n++; return n; }
  function updateCleaner(e, dt, d) {
    // fährt zum nächsten angemalten Feld und wischt es weg
    if (e.t <= 0) {
      e.t = U.rand(1.2, 2);
      let best = null, bd = 6 * TILE;
      for (const [k, v] of G.paint) if (v) { const x = (k % 1000) * TILE + 24, y = Math.floor(k / 1000) * TILE + 34, dd = U.dist(e.x, e.y, x, y); if (dd < bd) { bd = dd; best = [x, y]; } }
      if (best) { const [nx, ny] = U.norm(best[0] - e.x, best[1] - e.y); e.vx = nx * d.speed; e.vy = ny * d.speed; }
      else { const a = Math.random() * 6.28; e.vx = Math.cos(a) * d.speed * 0.6; e.vy = Math.sin(a) * d.speed * 0.6; }
    }
    if (move(e, e.vx * dt, e.vy * dt, 13)) { e.vx = -e.vx; e.vy = -e.vy; }
    if (e.vx) e.fx = Math.sign(e.vx);
    const k = key(Math.floor(e.x / TILE), Math.floor((e.y - 6) / TILE));
    if (G.paint.get(k)) { G.paint.set(k, 0); emit({ fx: 'dust', x: e.x, y: e.y, n: 4 }); }
  }
  function dropHerd(p) {
    let n = 0;
    for (const h of G.herd) if (h.owner === p.idx) { const it = addItem('lost', h.x, h.y); it.hx = h.hx; it.hy = h.hy; it.kind = h.kind; it.wait = G.time + 1.2; h.dead = true; n++; }
    if (n) { G.herd = G.herd.filter(h => !h.dead); emit({ s: 'down', fx: 'heart', x: p.x, y: p.y, n: 8 }); }
  }
  function updateHerd(dt) {
    if (!G.herd.length) return;
    const ps = G.players;
    // jedes Baby läuft hinter seinem Helden her (in einer Reihe)
    const cnt = [0, 0];
    for (const h of G.herd) {
      const p = ps[h.owner]; if (!p || !p.here) continue;
      const slot = ++cnt[h.owner], tr = G.trails && G.trails[h.owner], ti = 6 + (slot - 1) * 4; // vorne in der Baby-Schlange
      let tx = p.x - (p.fx || 1) * (24 + slot * 24), ty = p.y; if (tr && tr.length > ti) { tx = tr[ti][0]; ty = tr[ti][1]; }
      const d = U.dist(h.x, h.y, tx, ty);
      if (d > 320) { h.x = p.x; h.y = p.y; continue; }
      if (d > 6) { const [nx, ny] = U.norm(tx - h.x, ty - h.y), sp = Math.min(330, d * 3); move(h, nx * sp * dt, ny * sp * dt, 8); h.mv = true; } else h.mv = false;
    }
    if (G.nest) for (const p of ps) if (!p.down && U.dist(p.x, p.y, G.nest.x * TILE + 24, G.nest.y * TILE + 36) < 64) {
      let n = 0; for (const h of G.herd) if (h.owner === p.idx) { h.dead = true; n++; G.delivered++; if (G.role !== 'client') addBaby(p.idx, h.kind); } // gerettet: hängt sich hinten an die Schlange
      if (n) { G.herd = G.herd.filter(h => !h.dead); emit({ s: 'deliver', fx: 'heart', x: G.nest.x * TILE + 24, y: G.nest.y * TILE + 20, n: 20, txt: G.delivered + ' / ' + G.eggTotal, col: '#ffe066' }); }
    }
  }
  function updateKrake(e, dt, tp) {
    // wie der Robo-Rex: läuft, spritzt Tinten-Ringe, ruft später Quallen
    if (!e.rage && e.hp <= e.maxHp / 2) { e.rage = true; emit({ s: 'boss', shake: 0.5, fx: 'pop', x: e.x, y: e.y - 60, n: 40 }); }
    if (e.state === 'idle' || e.state === 'walk') {
      if (!e.met) { e.met = true; e.state = 'walk'; e.t = 2; emit({ s: 'boss', shake: 0.5 }); }
      if (tp) { const [nx, ny] = U.norm(tp.x - e.x, tp.y - e.y); move(e, nx * (e.rage ? 75 : 50) * dt, ny * (e.rage ? 75 : 50) * dt, 30); e.fx = Math.sign(nx) || e.fx; }
      if (e.t <= 0) { e.state = 'charge'; e.t = 0.9; emit({ s: 'click' }); }
    } else if (e.state === 'charge') {
      if (e.t <= 0) {
        e.n = (e.n || 0) + 1;
        if (e.n % 3 === 0 && tp) { // Tentakel-Schlag: drei Tintenkleckse direkt auf den Helden
          const [nx, ny] = U.norm(tp.x - e.x, tp.y - (e.y - 40));
          for (const a of [-0.35, 0, 0.35]) { const ca = Math.cos(a), sa = Math.sin(a); enemyShot(e.x, e.y - 40, (nx * ca - ny * sa) * 210, (nx * sa + ny * ca) * 210, 'tinte'); }
        } else { const n = e.rage ? 12 : 8, off = Math.random() * 6.28; for (let i = 0; i < n; i++) { const a = off + i * Math.PI * 2 / n; enemyShot(e.x + Math.cos(a) * 44, e.y - 40 + Math.sin(a) * 26, Math.cos(a) * 160, Math.sin(a) * 160, 'tinte'); } }
        emit({ s: 'shoot', fx: 'pop', x: e.x, y: e.y - 40, n: 16, shake: 0.2 });
        e.state = 'walk'; e.t = e.rage ? 1.8 : 2.6;
        if (e.rage && G.enemies.filter(o => o.type === 'qualle' && !o.dead).length < 3 && Math.random() < 0.6) addEnemy('qualle', e.x + U.rand(-90, 90), e.y - 30);
      }
    }
  }

  // ---------- Neue Ziele und Rätsel ----------
  // Getragene Eier / Raketen-Teile fallen bei einem Treffer herunter
  function dropCarry(p) {
    if (!p.carry) return;
    let x = p.x, y = p.y; if (!isFree(x, y)) { x = p.carryHome ? p.carryHome.x : x; y = p.carryHome ? p.carryHome.y : y; }
    const it = addItem(p.carry, x, y); it.hx = p.carryHome ? p.carryHome.x : x; it.hy = p.carryHome ? p.carryHome.y : y; it.wait = G.time + 0.8;
    p.carry = null; p.carryHome = null; emit({ s: 'bounce', fx: 'dust', x, y, n: 8 });
  }
  function hurtGuard(e) {
    const g = G.guard; e.gcd = G.time + 1.2;
    const [nx, ny] = U.norm(e.x - g.x, e.y - g.y); e.kx = nx * 420; e.ky = ny * 420;
    g.hp--; emit({ s: 'hurt', fx: 'heart', x: g.x, y: g.y - 30, n: 8, shake: 0.12 });
    if (g.hp <= 0) {
      // Dino-Mama ist erschöpft: die Welle fängt von vorn an (kein Verlieren)
      g.faint = G.time + 4;
      G.enemies.forEach(o => { if (o.wave && !o.dead) { o.dead = true; emit({ fx: 'pop', x: o.x, y: o.y, n: 10 }); } });
      G.wave.queue = []; G.wave.pause = 4.5; G.wave.retry = true;
      emit({ s: 'down', banner: '↺' });
    }
  }
  function updateWaves(dt) {
    const w = G.wave; if (!w || w.done >= w.total) return;
    const g = G.guard;
    if (g && g.hp <= 0 && G.time > g.faint) { g.hp = g.maxHp; emit({ s: 'revive', fx: 'heart', x: g.x, y: g.y - 30, n: 16 }); }
    if (w.pause > 0) {
      w.pause -= dt;
      if (w.pause <= 0) { w.queue = (G.level.waves[w.i] || '').split(''); w.spawnT = 0.3; w.retry = false; emit({ s: 'boss', banner: '🤖 ' + (w.i + 1) + ' / ' + w.total, shake: 0.2 }); }
      return;
    }
    if (w.queue.length) {
      w.spawnT -= dt;
      if (w.spawnT <= 0 && G.hatches.length) {
        w.spawnT = G.easy ? 1.4 : 1.0;
        const h = G.hatches[w.hatch++ % G.hatches.length], ch = w.queue.shift();
        const e = addEnemy(SPAWN_CH[ch] || 'schrottbot', h.x * TILE + 24, h.y * TILE + 40); e.wave = true; e.t = 0.3;
        h.open = G.time + 0.8; emit({ s: 'click', fx: 'metal', x: h.x * TILE + 24, y: h.y * TILE + 30, n: 10 });
      }
      return;
    }
    if (!G.enemies.some(e => e.wave && !e.dead)) {
      w.done++; w.i++;
      if (w.done < w.total) { w.pause = 3.5; emit({ s: 'star', banner: '✔ ' + w.done + ' / ' + w.total, fx: 'star', x: g ? g.x : 0, y: g ? g.y - 40 : 0, n: 30 }); if (g) g.hp = Math.min(g.maxHp, g.hp + 2); }
    }
  }
  // Fußball: der Ball rollt, prallt ab und kann ins Tor geschossen werden
  function kickBall(p, power) {
    const b = G.ball; if (!b || b.gone > 0) return false;
    if (U.dist(p.x, p.y - 10, b.x, b.y) > (power > 500 ? 80 : 32)) return false;
    let [nx, ny] = power > 500 ? [p.ax, p.ay] : U.norm(b.x - p.x, b.y - (p.y - 10));
    if (power > 500 && !(nx || ny)) [nx, ny] = [p.fx, 0];
    const l = Math.hypot(nx, ny) || 1; b.vx = nx / l * power; b.vy = ny / l * power;
    if (power > 500) emit({ s: 'kick', fx: 'dust', x: b.x, y: b.y + 10, n: 8 });
    return true;
  }
  function ballSolid(x, y) { const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE); const ch = G.grid[ty] && G.grid[ty][tx]; return ch === 'g' ? false : solidAt(tx, ty, true) || ch === '~'; }
  function updateBall(dt) {
    const b = G.ball; if (!b) return;
    if (b.gone > 0) { b.gone -= dt; if (b.gone <= 0) { b.x = b.hx; b.y = b.hy; b.vx = b.vy = 0; emit({ s: 'pop', fx: 'team', x: b.x, y: b.y + 10, n: 16 }); } return; }
    const R = 13;
    for (const p of alivePlayers()) if (p.moving && U.dist(p.x, p.y - 10, b.x, b.y) < 30) {
      const [nx, ny] = U.norm(b.x - p.x, b.y - (p.y - 10)); if (nx * p.ax + ny * p.ay > -0.2) { b.vx = nx * 330; b.vy = ny * 330; }
    }
    for (const e of G.enemies) if (!e.dead && U.dist(e.x, e.y - 14, b.x, b.y) < e.r + R) {
      const [nx, ny] = U.norm(b.x - e.x, b.y - (e.y - 14)); const sp = Math.max(260, Math.hypot(b.vx, b.vy) * 0.8);
      b.vx = nx * sp; b.vy = ny * sp; b.x = e.x + nx * (e.r + R + 1); b.y = e.y - 14 + ny * (e.r + R + 1);
      if (e.type === 'torwart' && !(G.saveT > G.time)) { G.saveT = G.time + 1; e.dizzy = G.time + 3.5; emit({ s: 'bounce', fx: 'dust', x: b.x, y: b.y, n: 6 }); }
    }
    const steps = Math.ceil(Math.hypot(b.vx, b.vy) * dt / 10) || 1;
    for (let i = 0; i < steps; i++) {
      const sx = b.vx * dt / steps, sy = b.vy * dt / steps;
      if (ballSolid(b.x + sx + Math.sign(sx) * R, b.y)) b.vx *= -0.75; else b.x += sx;
      if (ballSolid(b.x, b.y + sy + Math.sign(sy) * R)) b.vy *= -0.75; else b.y += sy;
    }
    const f = Math.pow(0.4, dt); b.vx *= f; b.vy *= f;
    const tx = Math.floor(b.x / TILE), ty = Math.floor(b.y / TILE);
    if (G.grid[ty] && G.grid[ty][tx] === 'g') {
      G.score++; b.gone = 1.6; b.vx = b.vy = 0;
      emit({ s: 'goal', fx: 'team', x: b.x, y: b.y, n: 60, shake: 0.4, banner: '⚽ TOR! ⚽', sub: G.score + ' / ' + goalNeed() });
    }
  }
  // Merk-Rätsel: der Kristall zeigt Farben, dann die Felder in der gleichen Reihenfolge betreten
  const SIMON_STEP = 0.85;
  function simonIdle() { const s = G.simon; return G.time > s.showT + s.seq.length * SIMON_STEP + 0.2; }
  function simonShow() {
    const s = G.simon; if (!s.seq.length) { const n = G.easy ? 3 : 4; for (let i = 0; i < n; i++) s.seq.push(U.randi(0, Math.min(3, G.simonTiles.length - 1))); }
    s.prog = 0; s.showT = G.time + 0.5; s.lastStep = -1;
  }
  function updateSimon(dt) {
    const s = G.simon; if (!s || s.ok) return;
    if (!s.seen && alivePlayers().some(p => U.dist(p.x, p.y, s.x * TILE + 24, s.y * TILE + 30) < 200)) { s.seen = true; simonShow(); }
    if (!simonIdle()) {
      const k = Math.floor((G.time - s.showT) / SIMON_STEP);
      if (k >= 0 && k < s.seq.length && k !== s.lastStep) { s.lastStep = k; emit({ s: 'simon' + s.seq[k] }); }
      return;
    }
    if (!s.seq.length) return;
    for (const p of alivePlayers()) {
      const tl = G.simonTiles.find(q => U.dist(p.x, p.y - 10, q.x * TILE + 24, q.y * TILE + 24) < 24);
      const was = p.onSimon; p.onSimon = tl || null;
      if (!tl || tl === was) continue;
      if (tl.col === s.seq[s.prog]) {
        s.prog++; tl.glow = G.time; emit({ s: 'simon' + tl.col, fx: 'star', x: tl.x * TILE + 24, y: tl.y * TILE + 30, n: 10 });
        if (s.prog >= s.seq.length) { s.ok = true; G.gatesOpen = true; emit({ s: 'gate', shake: 0.3, banner: '🎵 Super!', fx: 'team', x: s.x * TILE + 24, y: s.y * TILE + 24, n: 40 }); }
      } else { s.prog = 0; s.failT = G.time; emit({ s: 'buzz', fx: 'hit', x: tl.x * TILE + 24, y: tl.y * TILE + 30, n: 8 }); s.showT = G.time + 1.3; s.lastStep = -1; }
    }
  }
  // Fortschritt beim Level-Ziel
  function goalNeed() {
    const L = G.level;
    switch (G.goal) {
      case 'stars': case 'thieves': return G.starsTotal;
      case 'eggs': case 'parts': case 'treasure': case 'fossil': case 'herd': return G.eggTotal;
      case 'paint': return G.paintN;
      case 'targets': return G.torches.length;
      case 'rescue': return G.cageTotal;
      case 'ball': return L.need || 3;
      case 'lights': return G.torches.length;
      case 'waves': return G.wave ? G.wave.total : 0;
      case 'gems': return L.need || 40;
      default: return 0;
    }
  }
  function goalHave() {
    switch (G.goal) {
      case 'stars': case 'thieves': return G.stars;
      case 'eggs': case 'parts': case 'treasure': case 'fossil': case 'herd': return G.delivered;
      case 'paint': return paintedCount();
      case 'targets': return G.torches.filter(q => q.lit).length;
      case 'rescue': return G.cageTotal - G.cages.size;
      case 'ball': return G.score;
      case 'lights': return G.torches.filter(q => q.lit).length;
      case 'waves': return G.wave ? G.wave.done : 0;
      case 'gems': return Math.min(G.levelGems, goalNeed());
      default: return 0;
    }
  }
  function updateGoal(dt) {
    if (G.goalDone) { G.goalDoneT += dt; return; }
    const need = goalNeed(); if (!need || goalHave() < need) return;
    G.goalDone = true; G.goalDoneT = 0;
    if (G.portal) G.portal.open = true;
    if (G.goal === 'paint') for (const k of G.paint.keys()) if (!G.paint.get(k)) G.paint.set(k, 1);
    // Herde: die Babys sind schon beim Abgeben in die Schlange gekommen
    const sub = { paint: '🎨 🎨 🎨', herd: '🦕 🦕 🦕', targets: '🎯 🎯 🎯', eggs: '🐣 🐣 🐣', parts: '🚀', rescue: '🦕 ♥ 🦕', ball: '🏆', lights: '🔥 🔥 🔥', waves: '🛡 ♥', gems: '💎 💎 💎' }[G.goal] || '★ ★ ★';
    const at = G.nest ? [G.nest.x * TILE + 24, G.nest.y * TILE + 30] : G.portal ? [G.portal.x * TILE + 24, G.portal.y * TILE + 30] : [G.players[0].x, G.players[0].y];
    emit({ s: G.goal === 'stars' || G.goal === 'thieves' ? 'portal' : 'win', fx: 'star', x: at[0], y: at[1], n: 50, banner: '🎉 ' + sub + ' 🎉', sub: '🌀 ➜', shake: 0.3 });
    if (G.goal === 'eggs') { G.babies = (G.babies || 0) + G.eggTotal; chainFix(); }
  }
  function updateShots(dt) {
    for (const s of G.shots) {
      s.t -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
      const tx = Math.floor(s.x / TILE), ty = Math.floor((s.y + 12) / TILE);
      if (s.t <= 0) { s.dead = true; continue; }
      if ((s.owner >= 0 && hitTile(tx, ty)) || (s.kind !== 'zapfen' && solidAt(tx, ty, true)) || (s.kind === 'zapfen' && ty >= G.H - 1)) { s.dead = true; emit({ fx: s.kind === 'feuer' ? 'fire' : 'hit', x: s.x, y: s.y + 16, n: 5 }); continue; }
      if (s.owner < 0) {
        for (const p of G.players) if (p.here && !p.down && U.dist(s.x, s.y + 16, p.x, p.y - 10) < 22) { hurtPlayer(p, s.x - s.vx, s.y - s.vy); s.dead = true; emit({ fx: 'fire', x: s.x, y: s.y + 16, n: 8 }); break; }
        if (!s.dead && G.guard && G.wave && G.guard.hp > 0 && U.dist(s.x, s.y + 16, G.guard.x, G.guard.y - 20) < 34) { s.dead = true; hurtGuard({ x: s.x, y: s.y }); }
        continue;
      }
      const owner = G.players[s.owner];
      for (const e of G.enemies) {
        if (e.dead || (s.hitIds && s.hitIds.includes(e.id))) continue;
        if (U.dist(s.x, s.y, e.x, e.y - 14 - (e.z || 0)) < e.r + 8 && (e.z || 0) < 40) {
          damageEnemy(e, s.dmg, s.x - s.vx, s.y - s.vy, owner);
          if (s.pierce) s.hitIds.push(e.id); else { s.dead = true; break; }
        }
      }
    }
    G.shots = G.shots.filter(s => !s.dead);
  }

  function updateWorld(dt) {
    G.time += dt;
    if (G.dorf) { G.dorf.st += dt; if (G.dorf.st > Math.max(Dorf.arrEnd(G.dorf) + 9, Dorf.tourStart(G.dorf) + Dorf.tourLen(G.dorf) + 2) || G.dorf.skip) endDorf(); return; }
    for (const c of G.cages.values()) if (c.hitCd) c.hitCd = Math.max(0, c.hitCd - dt);
    updateWaves(dt);
    updateEnemies(dt);
    updateShots(dt);
    updateBall(dt);
    updateSimon(dt);
    updatePaint();
    updateHerd(dt);
    updateBabyHelp(dt);
    updateStrikes(dt);
    updateRollers(dt);
    const ps = G.players.filter(p => p.here);
    for (const p of G.players) if (p.ride > 0 || p.rideHome) { p.ride -= dt; if (p.ride <= 0 || p.down || !p.here) dismount(p); }
    // Gegenstände einsammeln
    for (const it of G.items) {
      for (const p of ps) {
        if (p.down || it.dead || U.dist(p.x, p.y, it.x, it.y) > 34) continue;
        if (it.type === 'coin') { G.gems++; G.levelGems++; Bank.add(1); it.dead = true; emit({ s: 'coin', fx: 'gem', x: it.x, y: it.y, n: 6 }); }
        else if (it.type === 'kid') {
          it.dead = true; const kk = Art.babyKind(it.id); addBaby(p.idx, kk); G.kids[0]++;
          try { if (G.role !== 'client') { const rec = JSON.parse(localStorage.getItem('koop-kids') || '{}'); if ((rec[G.level.id] || 0) < G.kids[0]) { rec[G.level.id] = G.kids[0]; localStorage.setItem('koop-kids', JSON.stringify(rec)); } } } catch (e) {}
          const all = G.kids[0] >= G.kids[1];
          emit({ s: all ? 'star' : 'free', fx: 'heart', x: it.x, y: it.y, n: all ? 30 : 14, txt: '🦕 ' + G.kids[0] + '/' + G.kids[1], col: '#7ad36b', banner: all ? '🦕 ' + G.kids[0] + ' / ' + G.kids[1] + ' 🎉' : null });
          if (all) G.players.forEach(q => { if (q.here) emit({ bub: 'herz', bp: q.idx, bt: 2.5 }); });
          else if (kk === 'gold') emit({ s: 'star', fx: 'star', x: p.x, y: p.y - 30, n: 26, txt: '✨🦕✨', col: '#ffd23f' }); // goldenes Baby
          else if ([25, 50, 100, 150, 200].includes(G.babies)) emit({ s: 'win', fx: 'team', x: p.x, y: p.y, n: 40, banner: '🦕 × ' + G.babies + ' 🎉' });
        }
        else if (it.type === 'lost') { if (!(it.wait > G.time)) { it.dead = true; G.herd.push({ x: it.x, y: it.y, hx: it.hx, hy: it.hy, kind: it.kind, owner: p.idx }); emit({ s: 'free', fx: 'heart', x: it.x, y: it.y, n: 10 }); } }
        else if (it.type === 'egg' || it.type === 'part' || it.type === 'chest' || it.type === 'bone') { if (!p.carry && !(it.wait > G.time)) { p.carry = it.type; p.carryHome = { x: it.hx || it.x, y: it.hy || it.y }; it.dead = true; emit({ s: 'egg', fx: 'star', x: it.x, y: it.y, n: 10 }); } }
        else if (it.type === 'ride' || it.type === 'fly') { if (!(p.ride > 0) && !((p.rideCd || 0) > G.time)) { p.rideKind = it.type; p.ride = it.type === 'fly' ? 20 : 25; p.rideHome = { x: it.x, y: it.y }; it.dead = true; emit({ s: 'team', fx: 'team', x: it.x, y: it.y, n: 16 }); } }
        else if (it.type === 'heart') { if (p.hp < MAX_HP) { p.hp++; it.dead = true; emit({ s: 'heart', fx: 'heart', x: it.x, y: it.y, n: 8, txt: '+1', col: '#ff3d6e', hp: p.idx }); } }
        else if (it.type === 'star') {
          it.dead = true; G.stars++;
          const left = G.starsTotal - G.stars;
          if (left > 0 || (G.goal !== 'stars' && G.goal !== 'thieves')) emit({ s: 'star', fx: 'star', x: it.x, y: it.y, n: 30, banner: '★ ' + G.stars + ' / ' + G.starsTotal });
          else emit({ fx: 'star', x: it.x, y: it.y, n: 40 });
        }
      }
    }
    G.items = G.items.filter(i => !i.dead);
    // Eier / Raketen-Teile abliefern
    if (G.nest) for (const p of ps) if (p.carry && !p.down && U.dist(p.x, p.y, G.nest.x * TILE + 24, G.nest.y * TILE + 36) < 58) {
      p.carry = null; p.carryHome = null; G.delivered++;
      emit({ s: 'deliver', fx: G.goal === 'parts' ? 'metal' : G.goal === 'treasure' ? 'gem' : G.goal === 'fossil' ? 'star' : 'heart', x: G.nest.x * TILE + 24, y: G.nest.y * TILE + 20, n: 16, txt: G.delivered + ' / ' + G.eggTotal, col: '#ffe066' });
    }
    for (const p of G.players) { if (p.carry && (p.down || !p.here)) dropCarry(p); if ((p.down || !p.here) && G.herd.some(h => h.owner === p.idx)) dropHerd(p); }
    updateGoal(dt);
    // Team-Schalter
    if (G.plates.length && !G.gatesOpen) {
      let n = 0;
      for (const pl of G.plates) {
        const was = pl.on;
        pl.on = ps.some(p => !p.down && U.dist(p.x, p.y - 10, pl.x * TILE + 24, pl.y * TILE + 24) < 26) || G.iceblocks.has(key(pl.x, pl.y));
        if (pl.on && !was) emit({ s: 'plate' });
        if (pl.on) n++;
      }
      const solo = ps.filter(p => !p.down).length < 2;
      if (n === G.plates.length || (solo && n > 0)) { G.gatesOpen = true; emit({ s: 'gate', shake: 0.3, banner: '🤝 Super!', fx: 'star', x: G.gates[0].x * TILE + 24, y: G.gates[0].y * TILE + 40, n: 40 }); }
      else if (n > 0) { G.plateHintT += dt; if (G.plateHintT > 1.2) { G.plateHintT = -3; const on = ps.find(p => G.plates.some(pl => pl.on && U.dist(p.x, p.y - 10, pl.x * TILE + 24, pl.y * TILE + 24) < 26)); if (on) emit({ bub: 'plate', bp: on.idx, bt: 3.5 }); } }
      else G.plateHintT = 0;
    }
    // Halte-Schalter: Tür ist nur offen, solange jemand drauf steht (und schließt nie auf einem Helden)
    if (G.holds.length) {
      for (const h of G.holds) h.on = ps.some(p => !p.down && U.dist(p.x, p.y - 10, h.x * TILE + 24, h.y * TILE + 24) < 26) || G.iceblocks.has(key(h.x, h.y));
      const solo = ps.filter(p => !p.down).length < 2;
      if (G.holds.some(h => h.on)) G.doorHoldT = 0.6; else G.doorHoldT = Math.max(0, (G.doorHoldT || 0) - dt);
      const want = solo || G.doorHoldT > 0;
      const margin = p => 36 + (G.role === 'host' && p.idx === 1 ? 50 : 0);
      const someoneInDoor = G.doors.some(d => ps.some(p => Math.abs(p.x - (d.x * TILE + 24)) < margin(p) && Math.abs(p.y - 10 - (d.y * TILE + 24)) < 34 + margin(p) - 36));
      if (want !== G.doorOpen && (want || !someoneInDoor)) { G.doorOpen = want; emit({ s: want ? 'plate' : 'click' }); }
    }
    // Feuer-Düsen: Rhythmus kommt aus der gemeinsamen Zeit, damit beide PCs dasselbe sehen
    for (const v of G.vents) if (ventFire(v)) for (const p of ps) if (!p.down && U.dist(p.x, p.y - 10, v.x * TILE + 24, v.y * TILE + 24) < 30) hurtPlayer(p, v.x * TILE + 24, v.y * TILE + 60);
    for (const q of G.switches) q.cd -= dt;
    // Rutsch-Eisblöcke: einer reicht zum Anschubsen, dann rutscht der Block bis zum nächsten Hindernis
    for (const p of ps) {
      if (p.down || !p.moving) { p.iceT = 0; continue; }
      const horiz = Math.abs(p.ax) >= Math.abs(p.ay), dx = horiz ? Math.sign(p.ax) : 0, dy = horiz ? 0 : Math.sign(p.ay);
      const fx = Math.floor((p.x + dx * 22) / TILE), fy = Math.floor((p.y - 10 + dy * 18) / TILE);
      const b = G.iceblocks.get(key(fx, fy));
      if (b && !b.dx && !b.dy && (fx !== Math.floor(p.x / TILE) || fy !== Math.floor((p.y - 10) / TILE))) {
        p.iceT = (p.iceB === b ? p.iceT : 0) + dt; p.iceB = b;
        if (p.iceT > 0.18) { b.dx = dx; b.dy = dy; b.mt = 0; p.iceT = 0; emit({ s: 'swing' }); }
      } else p.iceT = 0;
    }
    for (const b of [...G.iceblocks.values()]) {
      if (!b.dx && !b.dy) {
        // festgefahrener Block (nicht auf Platte, nicht am Start) rutscht nach einer Weile zurück – kein Steckenbleiben
        const onPlate = G.plates.some(q => q.x === b.x && q.y === b.y) || G.holds.some(q => q.x === b.x && q.y === b.y);
        if (onPlate || G.gatesOpen || (b.x === b.sx && b.y === b.sy)) { b.idle = 0; continue; }
        b.idle = (b.idle || 0) + dt;
        const homeFree = !G.iceblocks.has(key(b.sx, b.sy)) && !ps.some(p => U.dist(p.x, p.y - 10, b.sx * TILE + 24, b.sy * TILE + 24) < 40);
        if (b.idle > 7 && homeFree) {
          emit({ s: 'pop', fx: 'team', x: b.x * TILE + 24, y: b.y * TILE + 24, n: 14 });
          G.iceblocks.delete(key(b.x, b.y)); b.x = b.sx; b.y = b.sy; b.idle = 0; G.iceblocks.set(key(b.x, b.y), b);
          emit({ fx: 'team', x: b.x * TILE + 24, y: b.y * TILE + 24, n: 14 });
        }
        continue;
      }
      b.idle = 0;
      b.mt += dt;
      while (b.mt > 0.07) {
        b.mt -= 0.07;
        const nx = b.x + b.dx, ny = b.y + b.dy;
        const hitsHero = ps.some(p => !p.down && Math.floor(p.x / TILE) === nx && Math.floor((p.y - 10) / TILE) === ny);
        if (solidAt(nx, ny) || hitsHero || G.enemies.some(e => Math.floor(e.x / TILE) === nx && Math.floor((e.y - 10) / TILE) === ny)) {
          b.dx = b.dy = 0; emit({ s: 'bounce', fx: 'dust', x: b.x * TILE + 24, y: b.y * TILE + 44, n: 8 }); break;
        }
        G.iceblocks.delete(key(b.x, b.y)); b.x = nx; b.y = ny; G.iceblocks.set(key(nx, ny), b);
        // ein Block auf einem Stern sammelt ihn nicht ein – Sterne liegen nie in Rutschbahnen
      }
    }
    // Team-Felsblöcke: nur zu zweit schiebbar (allein, wenn der Freund fehlt)
    for (const r of G.rocks.values()) r.push = [null, null];
    for (const p of ps) {
      if (p.down || !p.moving) { p.pushT = 0; continue; }
      const horiz = Math.abs(p.ax) >= Math.abs(p.ay), dx = horiz ? Math.sign(p.ax) : 0, dy = horiz ? 0 : Math.sign(p.ay);
      const fx = Math.floor((p.x + dx * 22) / TILE), fy = Math.floor((p.y - 10 + dy * 18) / TILE);
      const r = G.rocks.get(key(fx, fy));
      if (r && (fx !== Math.floor(p.x / TILE) || fy !== Math.floor((p.y - 10) / TILE))) { p.pushT = (p.pushRock === r && p.pushDir === dx + ',' + dy ? p.pushT : 0) + dt; p.pushRock = r; p.pushDir = dx + ',' + dy; r.push[p.idx] = { dx, dy, t: p.pushT }; }
      else p.pushT = 0;
    }
    const partnerAway = ps.filter(p => !p.down).length < 2;
    for (const r of [...G.rocks.values()]) {
      const a = r.push[0], b = r.push[1], one = a || b;
      const ok = partnerAway ? (one && one.t > 0.45) : (a && b && a.dx === b.dx && a.dy === b.dy && a.t > 0.45 && b.t > 0.45);
      if (ok) {
        const nx = r.x + one.dx, ny = r.y + one.dy;
        const blocked = G.plates.some(q => q.x === nx && q.y === ny) || G.holds.some(q => q.x === nx && q.y === ny) || G.flags.some(q => q.x === nx && q.y === ny) || (G.portal && G.portal.x === nx && G.portal.y === ny) || G.items.some(it => Math.floor(it.x / TILE) === nx && Math.floor((it.y - 10) / TILE) === ny && it.type === 'star');
        if (!blocked && !solidAt(nx, ny) && !G.enemies.some(e => Math.floor(e.x / TILE) === nx && Math.floor((e.y - 10) / TILE) === ny)) {
          G.rocks.delete(key(r.x, r.y)); r.x = nx; r.y = ny; G.rocks.set(key(nx, ny), r);
          for (const p of ps) p.pushT = 0;
          emit({ s: 'bounce', fx: 'dust', x: nx * TILE + 24, y: ny * TILE + 44, n: 12, shake: 0.15 });
        }
      } else if (one && one.t > 1.0 && !partnerAway) {
        const who = a ? 0 : 1;
        if (!G.pushHintT || G.time > G.pushHintT) { G.pushHintT = G.time + 4; emit({ bub: 'push', bp: who, bt: 3 }); }
      }
    }
    // Fahnen
    for (const f of G.flags) if (!f.on) for (const p of ps) if (!p.down && U.dist(p.x, p.y, f.x * TILE + 24, f.y * TILE + 40) < 40) {
      f.on = true; G.checkpoint = [{ x: f.x * TILE + 10, y: f.y * TILE + 44 }, { x: f.x * TILE + 40, y: f.y * TILE + 44 }];
      emit({ s: 'heart', fx: 'star', x: f.x * TILE + 24, y: f.y * TILE + 30, n: 12, txt: '✔', col: '#7f7' });
      for (const q of ps) if (!q.down) q.hp = MAX_HP;
    }
    // Retten: Partner lässt die Blase platzen, sonst nach DOWN_T Sekunden von allein zurück
    for (const p of ps) {
      if (!p.down) continue;
      p.downT = (p.downT || 0) + dt;
      const o = G.players[1 - p.idx];
      if (o.here && !o.down && U.dist(o.x, o.y, p.x, p.y) < 64) {
        p.rv += dt / 1.3;
        if (p.rv >= 1) { p.down = false; p.hp = 3; p.inv = 2; p.rv = 0; p.downT = 0; emit({ s: 'revive', fx: 'star', x: p.x, y: p.y, n: 25, txt: '♥', col: '#7f7' }); }
      } else p.rv = Math.max(0, p.rv - dt * 0.5);
      if (p.down && p.downT >= DOWN_T && !ps.every(q => q.down)) { p.down = false; p.hp = 3; p.inv = 2; p.rv = 0; p.downT = 0; emit({ s: 'revive', fx: 'star', x: p.x, y: p.y, n: 18 }); }
    }
    // Alle umgefallen -> nach Ablauf der Blase zurück zur Fahne
    if (ps.length && ps.every(p => p.down)) {
      G.bothDownT += dt;
      if (G.bothDownT > 2.2 && ps.some(p => p.downT >= DOWN_T)) {
        G.bothDownT = 0;
        G.players.forEach((p, i) => { const s = G.checkpoint[i] || G.checkpoint[0]; p.x = p.tx = s.x; p.y = p.ty = s.y; p.hp = MAX_HP; p.down = false; p.rv = 0; p.downT = 0; p.inv = 2; p.tp++; p.vx = p.vy = 0; });
        // der Riesen-Robo muss wieder ein Stück zurück und kurz schlafen
        for (const e of G.enemies) if (e.type === 'riese') { const cp = G.checkpoint[0]; const back = G.spawns[0]; e.x = e.homeX; e.y = e.homeY; if (cp !== back && U.dist(cp.x, cp.y, e.homeX, e.homeY) > 9 * TILE) { const [nx, ny] = U.norm(e.homeX - cp.x, e.homeY - cp.y); e.x = cp.x + nx * 7 * TILE; e.y = cp.y + ny * 7 * TILE; if (!giantPass(Math.floor(e.x / TILE), Math.floor((e.y - 10) / TILE))) { e.x = e.homeX; e.y = e.homeY; } } e.state = 'sleep'; e.t = 3; }
        emit({ s: 'revive', banner: '↺ 🚩' });
      }
    } else G.bothDownT = 0;
    // Super-Kraft: jeder Held hat seine eigene Leiste
    for (const q of ps) { if (q.ult >= 1 && !q.down && !(q.ultT > 0)) { q.ultBubT = (q.ultBubT == null ? 0 : q.ultBubT) - dt; if (q.ultBubT <= 0) { if (q.ultBubT > -1) emit({ to: q.idx, s: 'star' }); q.ultBubT = 9; emit({ bub: 'team', bp: q.idx, bt: 3 }); } } else q.ultBubT = null; ultTick(q, dt); }
    for (const p of G.players) p.spReady = Math.max(0, p.spReady - dt);
    // Portal
    if (G.portal && G.portal.open) {
      const px = G.portal.x * TILE + 24, py = G.portal.y * TILE + 40;
      const inside = ps.filter(p => !p.down && U.dist(p.x, p.y, px, py) < 40);
      if (inside.length && !G.portalT) { G.portalT = 0.01; }
      if (G.portalT) { G.portalT += dt; if (G.portalT > 0.8) { G.portalT = 0; nextLevel(); } }
    }
  }
  function ventFire(v) { const ph = (G.time + v.x * 0.37 + v.y * 0.23) % 3.2; return ph > 1.0 && ph < 2.0; }
  function ventWarn(v) { const ph = (G.time + v.x * 0.37 + v.y * 0.23) % 3.2; return ph > 0.3 && ph <= 1.0; }
  // Gefühls-Blasen (Taste 1/2/3): Herz, Daumen hoch, Komm her – Reden ohne Worte
  function emote(p, n) {
    if (!p || p.down || !(n >= 1 && n <= 3)) return;
    if ((p.emoT || 0) > G.time) return; p.emoT = G.time + 0.6;
    emit({ bub: ['herz', 'super', 'komm'][n - 1], bp: p.idx, bt: 2.2, s: 'pop' });
  }
  // Super-Kraft (Ulti) je Held, 0..1 aufgeladen durch eigene Treffer
  const ULT = {
    rex:   { len: 2.2, banner: '🦖 RIESEN-BRÜLLER! 🦖' },
    dino:  { len: 4.0, banner: '🔥 FEUER-WIRBEL! 🔥' },
    robo:  { len: 3.2, banner: '⚡ LASER-DISCO! ⚡' },
    mecha: { len: 3.5, banner: '⚔️ SCHWERT-TORNADO! ⚔️' },
  };
  function special(p) {
    if (p.down || p.ultT > 0) return;
    if (!(p.ult >= 1)) { emit({ to: p.idx, s: 'click' }); return; }
    const u = ULT[p.hero] || ULT.rex;
    p.ult = 0; p.ultT = u.len; p.ultLen = u.len; p.ultHit = new Map(); p.ultRing = 0; p.ultBubT = null;
    p.inv = Math.max(p.inv, u.len + 0.3);
    emit({ s: 'team', fx: 'team', x: p.x, y: p.y, n: 60, shake: 0.5, banner: u.banner });
  }
  function ultHit(p, e, dmg, cd) {
    const bossy = ENEMY_DEF[e.type].boss, h = p.ultHit.get(e.id) || { at: -9, sum: 0 };
    if (G.time < h.at || (bossy && h.sum >= 7)) return;
    h.at = G.time + cd; h.sum += dmg; p.ultHit.set(e.id, h); e.hurt = 0; damageEnemy(e, dmg, p.x, p.y, p);
  }
  function ultTick(p, dt) {
    if (!(p.ultT > 0)) return;
    p.ultT = Math.max(0, p.ultT - dt); p.inv = Math.max(p.inv, 0.3);
    const el = (p.ultLen || 3) - p.ultT, live = G.enemies.filter(e => !e.dead && e.hp > 0);
    if (p.hero === 'rex') {
      // alle 0,5 s eine Brüll-Welle, die Gegner trifft und wegschubst
      const ring = Math.floor(el / 0.5);
      if (ring > p.ultRing && ring <= 4) { p.ultRing = ring; emit({ s: 'boss', shake: 0.35 }); }
      const r = ((el % 0.5) / 0.5) * 360;
      for (const e of live) { const d = U.dist(p.x, p.y, e.x, e.y); if (Math.abs(d - r) < 40 + e.r) { ultHit(p, e, 1.5, 0.45); if (!ENEMY_DEF[e.type].boss) { const [nx, ny] = U.norm(e.x - p.x, e.y - p.y); e.kx = nx * 420; e.ky = ny * 420; } } }
    } else if (p.hero === 'dino') {
      const rad = 70 + Math.sin(el * 2.2) * 30 + Math.min(1, el) * 70;
      for (let k = 0; k < 8; k++) { const a = el * 4.2 + k * Math.PI / 4, fx = p.x + Math.cos(a) * rad, fy = p.y - 20 + Math.sin(a) * rad * 0.7;
        for (const e of live) if (U.dist(fx, fy, e.x, e.y - 12) < 30 + e.r) ultHit(p, e, 1, 0.4); }
    } else if (p.hero === 'robo') {
      for (let k = 0; k < 4; k++) { const a = el * 2.3 + k * Math.PI / 2, cx = Math.cos(a), cy = Math.sin(a);
        for (const e of live) { const dx = e.x - p.x, dy = e.y - 12 - (p.y - 26), along = dx * cx + dy * cy, side = Math.abs(dx * cy - dy * cx); if (along > 0 && along < 470 && side < 20 + e.r) ultHit(p, e, 1, 0.35); } }
    } else {
      for (const e of live) if (U.dist(p.x, p.y - 14, e.x, e.y - 12) < 105 + e.r) ultHit(p, e, 1, 0.3);
      if (Math.floor(el * 4) !== Math.floor((el - dt) * 4)) hitTilesAround(p.x, p.y, 80);
    }
  }
  function dorfCount() { try { return +(localStorage.getItem('koop-dorf') || 0) || 0; } catch (e) { return 0; } }
  function nextLevel() {
    if (G.won || G.dorf) return;
    const n = G.lv + 1;
    // nach jedem Boss: alle Baby-Dinos ins Dino-Dorf bringen
    if (LEVELS[G.lv].boss && G.role !== 'client') {
      let visit = 0; try { visit = +(localStorage.getItem('koop-dorf-besuch') || 0) || 0; localStorage.setItem('koop-dorf-besuch', String(visit + 1)); } catch (e) {}
      const before = dorfCount(), add = G.babies || 0, fin = !!(LEVELS[G.lv].final || n >= LEVELS.length);
      try { localStorage.setItem('koop-dorf', String(before + add)); localStorage.setItem('koop-folger', '0'); localStorage.setItem('koop-kette', '["",""]'); Dorf.addWave(before, add); } catch (e) {}
      G.babies = 0; G.chain = ['', ''];
      emit({ dorf: [before, add, visit, fin ? 1 : 0], s: 'portal' });
      return;
    }
    finishLevel();
  }
  function endDorf() {
    if (!G.dorf || G.role === 'client') return;
    G.dorf = null; finishLevel();
  }
  function finishLevel() {
    const n = G.lv + 1;
    if (n >= LEVELS.length || LEVELS[G.lv].final || LEVELS[G.lv].bonus) {
      // nach dem Endboss werden Bonus-Park und Weltraum-Welt freigeschaltet
      const unlock = Math.max(LEVELS.findIndex(L => L.world === 'weltall'), LEVELS.findIndex(L => L.bonus));
      try { if (G.role !== 'client' && +(localStorage.getItem('koop-max') || 0) < unlock) localStorage.setItem('koop-max', String(unlock)); } catch (e) {}
      emit({ win: true, s: 'win' });
      return;
    }
    emit({ s: 'portal' });
    load(n);
    try { if (G.role !== 'client' && n > +(localStorage.getItem('koop-max') || 0)) localStorage.setItem('koop-max', String(n)); } catch (e) {}
  }

  // ---------- Darstellung ----------
  let camX = 0, camY = 0;
  // Splitscreen (zu zweit an einem PC): sind die Helden weit auseinander, bekommt jeder seine eigene Bildschirmhälfte
  let split = false, viewL = 0, viewR = VIEW_W, splitK = 0, lastLv = -1;
  const cams = [[0, 0], [0, 0]];
  function render(c, dt) {
    if (G.dorf) {
      const d = G.dorf, l = Dorf.landed(d.st, d);
      if (l > d.landed) { d.landed = l; Sound.play(l >= d.add ? 'star' : 'hop'); }
      Dorf.draw(c, d.st, d);
      return;
    }
    let want = false;
    if (G.role === 'local' && G.players[0].here && G.players[1].here) {
      const a = G.players[0], b = G.players[1], dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
      want = split ? (dx > 560 || dy > 280) : (dx > 720 || dy > 340);
      if (G.W * TILE <= VIEW_W && G.H * TILE <= VIEW_H) want = false;
    }
    if (want && !split) { cams[0] = [camX, camY]; cams[1] = [camX, camY]; }
    if (!want && split) { camX = (cams[0][0] + cams[1][0]) / 2; camY = (cams[0][1] + cams[1][1]) / 2; }
    if (G.lv !== lastLv) { lastLv = G.lv; splitK = want ? 1 : 0; }
    split = want; splitK = U.clamp(splitK + (split ? dt : -dt) * 4, 0, 1);
    if (!split) { viewL = 0; viewR = VIEW_W; renderView(c, dt, null, true); return; }
    c.fillStyle = '#111'; c.fillRect(0, 0, VIEW_W, VIEW_H);
    const HW = VIEW_W / 2, sh0 = G.shake;
    viewL = VIEW_W / 4; viewR = VIEW_W * 3 / 4;
    for (const i of [0, 1]) {
      Input.clip = [i * HW, (i + 1) * HW];
      c.save(); c.beginPath(); c.rect(i * HW, 0, HW, VIEW_H); c.clip(); c.translate(i * HW - VIEW_W / 4, 0);
      [camX, camY] = cams[i]; G.shake = sh0;
      renderView(c, i ? 0 : dt, G.players[i], false, dt);
      cams[i] = [camX, camY];
      c.restore();
      Input.clip = null;
    }
    G.shake = Math.max(0, sh0 - dt);
    // Trennlinie in den Farben der Spieler
    c.fillStyle = '#fff'; c.fillRect(HW - 3, 0, 6, VIEW_H);
    c.fillStyle = '#4de3ff'; c.fillRect(HW - 3, 0, 2, VIEW_H); c.fillStyle = '#ffb02e'; c.fillRect(HW + 1, 0, 2, VIEW_H);
    viewL = 0; viewR = VIEW_W;
    [camX, camY] = cams[0];
    const ox = G.W * TILE < VIEW_W ? (VIEW_W - G.W * TILE) / 2 : 0, oy = G.H * TILE < VIEW_H ? (VIEW_H - G.H * TILE) / 2 : 0;
    drawHud(c, dt, ox - camX - VIEW_W / 4, oy - camY, [0, 1].map(i => [i * HW - VIEW_W / 4 + ox - cams[i][0], oy - cams[i][1], i * HW, (i + 1) * HW]));
  }
  // Bilder der Super-Kräfte (läuft bei beiden Spielern gleich, nur aus Held + Restzeit berechnet)
  function drawUlt(c, p, t, top) {
    const el = (p.ultLen || 3) - p.ultT, fade = Math.min(1, p.ultT * 3), col = HEROES[p.hero].color;
    c.save();
    if (p.hero === 'rex') {
      if (!top) { for (let k = 0; k < 2; k++) { const ph = ((el + k * 0.25) % 0.5) / 0.5, r = ph * 360; if (el + k * 0.25 > 2.05) continue;
          c.globalAlpha = (1 - ph) * fade; c.strokeStyle = k ? '#ffe066' : '#ff7a2f'; c.lineWidth = 14 * (1 - ph) + 3; c.beginPath(); c.ellipse(p.x, p.y, r, r * 0.6, 0, 0, Math.PI * 2); c.stroke();
          c.fillStyle = 'rgba(255,200,80,0.12)'; c.fill(); } }
      else { c.globalAlpha = fade; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * 0.35 * p.fx + (p.fx < 0 ? Math.PI : 0) * 0, ln = 40 + ((el * 3 + k * 0.3) % 1) * 60, sx = p.x + p.fx * 46, sy = p.y - 70;
          c.strokeStyle = '#fff'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); const aa = (p.fx > 0 ? 0 : Math.PI) + (k - 2) * 0.32; c.moveTo(sx + Math.cos(aa) * ln, sy + Math.sin(aa) * ln); c.lineTo(sx + Math.cos(aa) * (ln + 24), sy + Math.sin(aa) * (ln + 24)); c.stroke(); } }
    } else if (p.hero === 'dino') {
      const rad = 70 + Math.sin(el * 2.2) * 30 + Math.min(1, el) * 70;
      for (let k = 0; k < 8; k++) { const a = el * 4.2 + k * Math.PI / 4, fx = p.x + Math.cos(a) * rad, fy = p.y - 20 + Math.sin(a) * rad * 0.7; if ((Math.sin(a) > 0) !== !!top) continue;
        c.globalAlpha = fade; for (let q = 4; q >= 0; q--) { const b = a - q * 0.09, tx = p.x + Math.cos(b) * rad, ty = p.y - 20 + Math.sin(b) * rad * 0.7; Art.circle(c, tx, ty, 16 - q * 2.6, q ? `rgba(255,${120 + q * 20},30,${0.5 - q * 0.08})` : '#ffd23f'); }
        Art.circle(c, fx, fy, 9, '#fff6c0'); }
      if (!top) { c.globalAlpha = 0.25 * fade; c.fillStyle = '#ff8c1a'; c.beginPath(); c.ellipse(p.x, p.y, rad, rad * 0.7, 0, 0, Math.PI * 2); c.fill(); }
    } else if (p.hero === 'robo') {
      if (top) { c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
        for (let k = 0; k < 4; k++) { const a = el * 2.3 + k * Math.PI / 2, ex = p.x + Math.cos(a) * 470, ey = p.y - 26 + Math.sin(a) * 470, hue = (k * 90 + t * 200) % 360;
          for (const [w, al] of [[26, 0.25], [12, 0.6], [4, 1]]) { c.globalAlpha = al * fade; c.strokeStyle = w === 4 ? '#fff' : `hsl(${hue},100%,60%)`; c.lineWidth = w; c.beginPath(); c.moveTo(p.x, p.y - 26); c.lineTo(ex, ey); c.stroke(); } }
        c.globalAlpha = fade; Art.circle(c, p.x, p.y - 26 - 30, 16, `hsl(${(t * 300) % 360},90%,65%)`, '#fff', 3); c.globalCompositeOperation = 'source-over'; }
      else { c.globalAlpha = 0.3 * fade; for (let k = 0; k < 6; k++) { const a = t * 1.5 + k; Art.circle(c, p.x + Math.cos(a) * 140, p.y + Math.sin(a) * 60, 22, `hsl(${(k * 60 + t * 120) % 360},90%,60%)`); } }
    } else {
      const sp = el * 14;
      if (!top) { c.globalAlpha = 0.45 * fade; c.strokeStyle = '#9fd0ff'; c.lineWidth = 8; for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(p.x, p.y - 10, 105 - k * 22, (105 - k * 22) * 0.55, 0, sp + k * 2, sp + k * 2 + 2.4); c.stroke(); } }
      else { c.globalAlpha = fade; for (let k = 0; k < 2; k++) { const a = sp + k * Math.PI; c.save(); c.translate(p.x, p.y - 20); c.scale(1, 0.6); c.rotate(a);
          c.fillStyle = '#e8f2ff'; c.strokeStyle = '#3d7bff'; c.lineWidth = 3; c.beginPath(); c.moveTo(18, -7); c.lineTo(100, -4); c.lineTo(112, 0); c.lineTo(100, 4); c.lineTo(18, 7); c.closePath(); c.fill(); c.stroke();
          c.fillStyle = '#ffd23f'; c.fillRect(10, -12, 8, 24); c.restore(); }
        c.globalAlpha = 0.5 * fade; c.strokeStyle = '#fff'; c.lineWidth = 3; for (let k = 0; k < 4; k++) { const a = sp * 1.3 + k * 1.57; c.beginPath(); c.arc(p.x, p.y - 20, 70 + k * 8, a, a + 0.8); c.stroke(); } }
    }
    c.restore();
  }
  function renderView(c, dt, focus, hud, camDt) {
    const me = G.players[G.myIdx] || G.players[0];
    let fx, fy;
    if (focus) { fx = focus.x; fy = focus.y; }
    else if (G.role === 'local') { const a = G.players[0], b = G.players[1]; fx = (a.x + b.x) / 2; fy = (a.y + b.y) / 2; }
    else { fx = me.x; fy = me.y; }
    const mL = focus ? -VIEW_W / 4 : 0, mR = focus ? VIEW_W / 4 : 0;
    const tx = U.clamp(fx - VIEW_W / 2, mL, Math.max(mL, G.W * TILE - VIEW_W + mR)), ty = U.clamp(fy - 20 - VIEW_H / 2, 0, Math.max(0, G.H * TILE - VIEW_H));
    const cdt = camDt == null ? dt : camDt;
    camX = U.lerp(camX, tx, Math.min(1, cdt * 8)); camY = U.lerp(camY, ty, Math.min(1, cdt * 8));
    if (Math.abs(camX - tx) > 400 || Math.abs(camY - ty) > 400) { camX = tx; camY = ty; }
    let ox = !focus && G.W * TILE < VIEW_W ? (VIEW_W - G.W * TILE) / 2 : 0, oy = G.H * TILE < VIEW_H ? (VIEW_H - G.H * TILE) / 2 : 0;
    const sh = G.shake > 0 ? G.shake * 14 : 0; G.shake = Math.max(0, G.shake - dt);
    if (!focus) { c.fillStyle = '#111'; c.fillRect(0, 0, VIEW_W, VIEW_H); }
    c.save();
    // Boss besiegt: Kamera zoomt kurz auf die Stelle (nur Bild)
    if (G.koAt) { const k = (G.time - G.koAt.t) / 1.6; if (k >= 1 || k < 0) G.koAt = null; else { const z = 1 + 0.16 * Math.sin(Math.PI * Math.min(1, k * 1.6)) * (k < 0.625 ? 1 : 0), sx = G.koAt.x - camX + ox, sy = G.koAt.y - 30 - camY + oy; c.translate(sx, sy); c.scale(z, z); c.translate(-sx, -sy); } }
    c.translate(Math.round(-camX + ox + U.rand(-sh, sh)), Math.round(-camY + oy + U.rand(-sh, sh)));
    c.drawImage(G.bg, 0, 0);
    const t = G.time;
    {
      // bewegtes Wasser / Lava / Sterne
      const th = G.level.theme || (G.level.boss ? 'boss' : G.level.world), lava = th === 'lava', space = th === 'weltall', sky = th === 'wolken';
      const x0 = Math.max(0, Math.floor(camX / TILE) - 1), x1 = Math.min(G.W - 1, Math.floor((camX + VIEW_W) / TILE) + 1), y0 = Math.max(0, Math.floor(camY / TILE) - 1), y1 = Math.min(G.H - 1, Math.floor((camY + VIEW_H) / TILE) + 1);
      const shore = [[], [], [], []];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const g0 = G.grid[y][x]; if (g0 === '~') { Art.liquid(c, x * TILE, y * TILE, lava, space, t, sky);
          // Lava: ab und zu spritzt eine kleine Fontäne hoch
          if (lava && (x * 7 + y * 13) % 17 === 0) { const ph = (t * 0.45 + x * 0.31 + y * 0.17) % 3; if (ph < 0.9) { const k = ph / 0.9; for (let d = 0; d < 5; d++) { const vx = (d - 2) * 18, h = 70 - Math.abs(d - 2) * 14, px = x * TILE + 24 + vx * k, py = y * TILE + 24 - h * 4 * k * (1 - k); Art.circle(c, px, py, 4.5 - k * 2, d % 2 ? '#ffd23f' : '#ff7a1a'); } } }
          // Lava: Dampf und Funken steigen auf
          if (lava && (x * 3 + y * 5) % 7 === 0) { const ph = (t * 0.6 + x * 0.37 + y * 0.21) % 1; c.fillStyle = `rgba(255,${180 + ph * 60},${120 + ph * 100},${0.35 * (1 - ph)})`; c.beginPath(); c.arc(x * TILE + 24 + Math.sin(ph * 6 + x) * 6, y * TILE + 20 - ph * 50, 6 + ph * 12, 0, Math.PI * 2); c.fill(); }
          // Wellen schwappen ans Ufer
          if (!lava && !space && !sky) for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const r2 = G.grid[y + dy]; const n2 = r2 && r2[x + dx]; if (!n2 || n2 === '~' || n2 === '#' || n2 === 'R') continue;
            const w = (Math.sin(t * 2.2 + x * 0.9 + y * 0.7) + 1) / 2, d = 5 + w * 6; shore[Math.round(w * 3)].push(x, y, dx, dy, d); } }
        else if (g0 === '<' || g0 === '>' || g0 === '{' || g0 === '}') Art.belt(c, x * TILE, y * TILE, g0, G.level.world === 'meer' ? 1 : G.level.world === 'wolken' ? 2 : 0, t);
        else if (g0 === '#' && space && (x * 7 + y * 3) % 3 === 0) { const a = (Math.sin(t * 2.5 + x * 1.3 + y * 0.7) + 1) / 2; Art.glowDot(c, x * TILE + 24, y * TILE + 30, 15, '255,255,255', a * 0.8); }
        else if (g0 === 'i' && (x * 5 + y * 3) % 4 === 0) { const a = Math.sin(t * 1.7 + x * 2.1 + y * 1.3); if (a > 0.75) { const k = (a - 0.75) / 0.25; c.globalAlpha = k; Art.star(c, x * TILE + 12 + (x * 13) % 24, y * TILE + 10 + (y * 7) % 26, 5 * k + 1, 1.2, '#fff'); c.globalAlpha = 1; } } }
      Art.liquidFlush(c);
      // Uferwellen: nach Helligkeit gesammelt, je Stufe ein Strich
      c.lineWidth = 3; for (let q = 0; q < 4; q++) { const a = shore[q]; if (!a.length) continue; c.strokeStyle = `rgba(255,255,255,${0.25 + q / 3 * 0.35})`; c.beginPath();
        for (let i = 0; i < a.length; i += 5) { const x = a[i], y = a[i + 1], dx = a[i + 2], dy = a[i + 3], d = a[i + 4];
          if (dy) { const yy = y * TILE + (dy > 0 ? TILE - d : d); c.moveTo(x * TILE + 3, yy); c.quadraticCurveTo(x * TILE + 24, yy + dy * 4, x * TILE + TILE - 3, yy); }
          else { const xx = x * TILE + (dx > 0 ? TILE - d : d); c.moveTo(xx, y * TILE + 3); c.quadraticCurveTo(xx + dx * 4, y * TILE + 24, xx, y * TILE + TILE - 3); } }
        c.stroke(); }
    }
    // Roboter-Burg: kleine Warnlampen an den Metallwänden blinken
    { const th2 = G.level.theme || (G.level.boss ? 'boss' : G.level.world);
      if (th2 === 'burg' || th2 === 'boss') { const x0 = Math.max(0, Math.floor(camX / TILE)), x1 = Math.min(G.W - 1, Math.floor((camX + VIEW_W) / TILE) + 1), y0 = Math.max(0, Math.floor(camY / TILE)), y1 = Math.min(G.H - 1, Math.floor((camY + VIEW_H) / TILE) + 1);
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (G.grid[y][x] === '#' && (x * 7 + y * 3) % 9 === 0) { const on = Math.sin(t * 3 + x * 1.3 + y) > 0.2, px = x * TILE + 24, py = y * TILE + 24, col = (x + y) % 3 ? '#ff3d3d' : '#ffb02e';
          Art.circle(c, px, py, 5, on ? col : '#5a2020', '#222', 1.5); if (on) { c.globalAlpha = 0.3; Art.circle(c, px, py, 11, col); c.globalAlpha = 1; } } } }
    // Wolken-Insel: bunte Heißluftballons schweben im Himmel
    if (G.level.world === 'wolken' && !G.level.boss) {
      if (G.balRows == null) { const rows = []; for (let y = 1; y < G.H - 1; y++) { let n = 0; for (let x = 0; x < G.W; x++) if (G.grid[y][x] === '~') n++; rows.push([n, y]); } rows.sort((a, b) => b[0] - a[0]); G.balRows = rows.slice(0, 2).filter(r => r[0] >= 6).map(r => r[1]); }
      G.balRows.forEach((ry, i) => { const span = G.W * TILE + 200, bx = ((t * (14 + i * 6) * (i ? -1 : 1) + i * 700) % span + span) % span - 100, gx = Math.floor(bx / TILE), row = G.grid[ry];
        if (row[gx] !== '~') return; const by = ry * TILE + 30 + Math.sin(t * 0.9 + i) * 6, cols = i ? ['#ff5a5a', '#ffe14d'] : ['#4aa8ff', '#ffffff'];
        c.strokeStyle = '#6a4a2a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(bx - 9, by - 12); c.lineTo(bx - 6, by + 4); c.moveTo(bx + 9, by - 12); c.lineTo(bx + 6, by + 4); c.stroke();
        Art.rrect(c, bx - 7, by + 2, 14, 10, 3, '#a06a36', '#5a3a1a', 1.5);
        for (let k = 0; k < 4; k++) { c.fillStyle = cols[k % 2]; c.beginPath(); c.ellipse(bx, by - 30, 22 - k * 5.5, 24, 0, 0, Math.PI * 2); c.fill(); }
        c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(bx, by - 30, 22, 24, 0, 0, Math.PI * 2); c.stroke(); }); }
    // Tempel: geheimnisvolle Runen an den Wänden glimmen auf und ab
    if (G.level.world === 'tempel') { const x0 = Math.max(0, Math.floor(camX / TILE)), x1 = Math.min(G.W - 1, Math.floor((camX + VIEW_W) / TILE) + 1), y0 = Math.max(0, Math.floor(camY / TILE)), y1 = Math.min(G.H - 1, Math.floor((camY + VIEW_H) / TILE) + 1);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (G.grid[y][x] === '#' && (x * 5 + y * 11) % 13 === 0) { const a = (Math.sin(t * 1.5 + x * 0.8 + y * 1.7) + 1) / 2, px = x * TILE + 24, py = y * TILE + 22;
        Art.glowDot(c, px, py, 18, '120,230,255', 0.5 * a); c.strokeStyle = `rgba(150,240,255,${0.35 + a * 0.6})`; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath();
        const k = (x + y) % 3; if (k === 0) { c.arc(px, py, 7, 0.4, Math.PI * 2 - 0.4); c.moveTo(px, py - 3); c.lineTo(px, py + 3); } else if (k === 1) { c.moveTo(px - 7, py + 6); c.lineTo(px, py - 7); c.lineTo(px + 7, py + 6); c.moveTo(px - 4, py + 1); c.lineTo(px + 4, py + 1); } else { c.moveTo(px - 6, py - 6); c.lineTo(px + 6, py + 6); c.moveTo(px + 6, py - 6); c.lineTo(px - 6, py + 6); c.moveTo(px, py - 8); c.lineTo(px, py + 8); }
        c.stroke(); c.lineCap = 'butt'; } }
    // Piraten-Bucht: ein kleines Segelschiff kreuzt auf dem Wasser
    if (G.level.world === 'pirat' && !G.level.boss) {
      if (G.shipRow == null) { let best = -1, br = -1; for (let y = 0; y < G.H; y++) { let n = 0; for (let x = 0; x < G.W; x++) if (G.grid[y][x] === '~') n++; if (n > best) { best = n; br = y; } } G.shipRow = best >= 8 ? br : -1; }
      if (G.shipRow >= 0) { const span = G.W * TILE, sx = (t * 26) % (span + 200) - 100, gx = Math.floor(sx / TILE), row = G.grid[G.shipRow];
        if (row[gx] === '~' && row[Math.max(0, gx - 1)] === '~' && row[Math.min(G.W - 1, gx + 1)] === '~') { const sy = G.shipRow * TILE + 34 + Math.sin(t * 2) * 2;
          c.save(); c.translate(sx, sy); c.rotate(Math.sin(t * 1.6) * 0.05);
          c.fillStyle = '#7a4a22'; c.beginPath(); c.moveTo(-26, -6); c.lineTo(26, -6); c.lineTo(18, 6); c.lineTo(-18, 6); c.closePath(); c.fill(); c.strokeStyle = '#3a2210'; c.lineWidth = 2; c.stroke();
          c.fillStyle = '#3a2210'; c.fillRect(-1.5, -40, 3, 34);
          c.fillStyle = '#fff6e0'; c.beginPath(); c.moveTo(2, -38); c.quadraticCurveTo(20, -24, 2, -10); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-2, -36); c.quadraticCurveTo(-16, -24, -2, -12); c.closePath(); c.fill();
          c.fillStyle = '#111'; c.fillRect(1, -48, 12, 8); c.fillStyle = '#fff'; c.beginPath(); c.arc(7, -44, 2, 0, Math.PI * 2); c.fill();
          c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-34, 8); c.quadraticCurveTo(-28, 4, -22, 8); c.stroke();
          c.restore(); } } }
    const vx0 = camX - 60, vx1 = camX + VIEW_W + 60, vy0 = camY - 80, vy1 = camY + VIEW_H + 120;
    const vis = (x, y) => x > vx0 && x < vx1 && y > vy0 && y < vy1;
    // Boden-Objekte
    for (const pl of G.plates) Art.plate(c, pl.x * TILE, pl.y * TILE, pl.on || G.gatesOpen, t);
    for (const q of G.goalTiles) Art.goalNet(c, q.x * TILE, q.y * TILE, t);
    if (G.paintN) { const ps = G.paintSeen || (G.paintSeen = new Map()); for (const [k, v] of G.paint) { const x = k % 1000, y = Math.floor(k / 1000); const was = ps.get(k); if (was == null || (was[0] !== v)) ps.set(k, [v, was == null ? -9 : G.time]); const pk = Math.min(1, (G.time - ps.get(k)[1]) / 0.25); if (!vis(x * TILE, y * TILE)) continue; if (v && pk < 1) { const sc = 0.3 + 0.7 * (1 - Math.pow(1 - pk, 3)) + Math.sin(pk * Math.PI) * 0.15; c.save(); c.translate(x * TILE + 24, y * TILE + 24); c.scale(sc, sc); c.translate(-(x * TILE + 24), -(y * TILE + 24)); Art.paintTile(c, x * TILE, y * TILE, v, HEROES[G.players[v - 1].hero].color, t); c.restore(); continue; } Art.paintTile(c, x * TILE, y * TILE, v, v ? HEROES[G.players[v - 1].hero].color : null, t); } }
    for (const h of G.hatches) Art.hatch(c, h.x * TILE, h.y * TILE, h.open > G.time, t);
    if (G.simon) {
      const sm = G.simon, k = Math.floor((G.time - sm.showT) / SIMON_STEP), showing = k >= 0 && k < sm.seq.length && (G.time - sm.showT) % SIMON_STEP < SIMON_STEP * 0.75;
      sm.cur = showing ? sm.seq[k] : -1;
      for (const q of G.simonTiles) Art.simonTile(c, q.x * TILE, q.y * TILE, q.col, sm.ok || sm.cur === q.col || G.time - (q.glow || -9) < 0.5 || (G.time - sm.failT < 0.6 && Math.floor(t * 12) % 2), t);
    }
    if (G.nest && G.goal === 'herd') Art.nest(c, G.nest.x * TILE, G.nest.y * TILE, G.delivered, G.eggTotal, true, 9, t);
    if (G.nest && G.goal === 'eggs') Art.nest(c, G.nest.x * TILE, G.nest.y * TILE, G.delivered, G.eggTotal, G.goalDone, G.goalDoneT, t);
    for (let y = 0; y < G.H; y++) for (let x = 0; x < G.W; x++) {
      const ch = G.grid[y][x]; if (ch !== 'a' && ch !== 'b' && ch !== 'w') continue;
      if (!vis(x * TILE, y * TILE)) continue;
      if (ch === 'w') Art.bridge(c, x * TILE, y * TILE, G.bridgeOn, G.level.world, t);
      else Art.barrier(c, x * TILE, y * TILE, ch === 'a' ? '#ff4d4d' : '#3a7bff', ch === 'a' ? G.redUp : !G.redUp, t);
    }
    G.teles.forEach((q, i) => Art.tele(c, q.x * TILE, q.y * TILE, i >> 1, t));
    if (G.doors.length) for (const h of G.holds) {
      const d = G.doors.reduce((a, b) => U.dist(a.x, a.y, h.x, h.y) < U.dist(b.x, b.y, h.x, h.y) ? a : b);
      c.save(); c.setLineDash([8, 10]); c.lineDashOffset = -t * 40; c.strokeStyle = h.on ? 'rgba(80,255,255,0.9)' : 'rgba(80,160,255,0.45)'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(h.x * TILE + 24, h.y * TILE + 24); c.lineTo(d.x * TILE + 24, d.y * TILE + 24); c.stroke(); c.restore();
    }
    // Hinweis-Linie: Halte-Schalter gehört zur Energie-Tür (gepunktet, fließt zur Tür)
    if (G.doors.length) for (const h of G.holds) {
      let bd = 1e9, d0 = null; for (const d of G.doors) { const dd = Math.abs(d.x - h.x) + Math.abs(d.y - h.y); if (dd < bd) { bd = dd; d0 = d; } }
      if (!d0 || bd > 14) continue;
      c.save(); c.setLineDash([6, 10]); c.lineDashOffset = -t * 30; c.lineWidth = 3;
      c.strokeStyle = h.on || G.doorOpen ? 'rgba(120,255,140,0.75)' : 'rgba(80,220,255,0.45)';
      c.beginPath(); c.moveTo(h.x * TILE + 24, h.y * TILE + 24); c.lineTo(d0.x * TILE + 24, d0.y * TILE + 24); c.stroke(); c.restore();
    }
    for (const h of G.holds) Art.hold(c, h.x * TILE, h.y * TILE, h.on, t);
    for (const v of G.vents) Art.vent(c, v.x * TILE, v.y * TILE, ventWarn(v), ventFire(v), t);
    // Weltall: kleine Asteroiden schweben drehend im All
    if (G.level.world === 'weltall') { if (!G.astro || G.astro.lv !== G.lv) { G.astro = []; G.astro.lv = G.lv; for (let y = 1; y < G.H - 1; y++) for (let x = 1; x < G.W - 1; x++) { if (G.grid[y][x] !== '~' || G.grid[y][x - 1] !== '~' || G.grid[y][x + 1] !== '~' || ((x * 89 + y * 47) % 100) > 7) continue; G.astro.push({ x: x * TILE + 24, y: y * TILE + 24, r: 8 + (x * 13 + y * 7) % 8, s: ((x + y) % 2 ? 1 : -1) * (0.3 + (x % 5) * 0.1) }); } }
      // Sternschnuppe saust ab und zu über den Weltraum (nur über dem Sternenhimmel sichtbar)
      { const per = 7, k = (G.time % per) / 0.9, n = Math.floor(G.time / per); if (k < 1) { const sx = camX + 120 + ((n * 211) % 600), sy = camY + 40 + ((n * 97) % (VIEW_H - 200)), x = sx + k * 260, y = sy + k * 130, tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
        if ((G.grid[ty] || [])[tx] === '~' && (G.grid[Math.floor((y - 40) / TILE)] || [])[Math.floor((x - 80) / TILE)] === '~') { const gr = c.createLinearGradient(x - 80, y - 40, x, y); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, `rgba(255,255,230,${0.9 * Math.sin(k * Math.PI)})`); c.strokeStyle = gr; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 80, y - 40); c.lineTo(x, y); c.stroke(); c.lineCap = 'butt'; Art.star(c, x, y, 6, 2.5, '#fff'); } } }
      // ferne Planeten mit Ring im Weltraum (nur Bild)
      if (!G.planets || G.planets.lv !== G.lv) { G.planets = []; G.planets.lv = G.lv; const v = (x, y) => (G.grid[y] || [])[x] === '~';
        for (let y = 2; y < G.H - 2; y++) for (let x = 1; x < G.W - 1; x++) { if (((x * 37 + y * 53) % 100) > 6) continue; let ok = true; for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1; dx++) if (!v(x + dx, y + dy)) { ok = false; break; }
          if (ok && !G.planets.some(q => Math.abs(q.tx - x) + Math.abs(q.ty - y) < 10)) G.planets.push({ tx: x, ty: y, x: x * TILE + 24, y: y * TILE + 24, h: G.planets.length % 3 }); } }
      for (const q of G.planets) { const py = q.y + Math.sin(t * 0.4 + q.x) * 4; if (!vis(q.x, py)) continue; const cols = [['#ff9a5a', '#d8603a'], ['#7ad0ff', '#3a8ad8'], ['#c89aff', '#8a5ad8']][q.h], r = 24;
        c.save(); c.translate(q.x, py); c.rotate(-0.35);
        c.strokeStyle = 'rgba(255,230,180,0.75)'; c.lineWidth = 4; c.beginPath(); c.ellipse(0, 0, r * 1.75, r * 0.45, 0, Math.PI, Math.PI * 2); c.stroke();
        const gr = c.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r); gr.addColorStop(0, cols[0]); gr.addColorStop(1, cols[1]); c.fillStyle = gr; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
        c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(-r, -6, r * 2, 4); c.fillRect(-r, 5, r * 2, 3); c.restore();
        c.beginPath(); c.ellipse(0, 0, r * 1.75, r * 0.45, 0, 0, Math.PI); c.stroke(); c.restore(); }
      for (const a of G.astro) { const ay = a.y + Math.sin(t * 0.8 + a.x) * 6; if (!vis(a.x, ay)) continue; c.save(); c.translate(a.x, ay); c.rotate(t * a.s);
        c.fillStyle = '#9a8fb4'; c.beginPath(); for (let k = 0; k < 8; k++) { const ang = k * 0.785, rr = a.r * (0.8 + ((k * 7 + a.r) % 5) * 0.07); c.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); } c.closePath(); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 1.5; c.stroke();
        Art.circle(c, -a.r * 0.25, -a.r * 0.2, a.r * 0.25, 'rgba(0,0,0,0.25)'); Art.circle(c, a.r * 0.3, a.r * 0.25, a.r * 0.15, 'rgba(0,0,0,0.25)'); c.fillStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.arc(0, 0, a.r * 0.8, Math.PI * 1.1, Math.PI * 1.6); c.lineTo(0, 0); c.fill(); c.restore(); } }
    // dunkle Tiefsee: leuchtende Quallen schweben langsam auf und ab
    if (G.dark && G.level.world === 'meer') { if (!G.jelly || G.jelly.lv !== G.lv) { G.jelly = []; G.jelly.lv = G.lv; for (let y = 1; y < G.H - 1; y++) for (let x = 1; x < G.W - 1; x++) if (G.grid[y][x] === '.' && ((x * 61 + y * 113) % 100) < 2) G.jelly.push({ x: x * TILE + 24, y: y * TILE + 24, h: (x + y) % 3 }); }
      for (const j of G.jelly) { const jx = j.x + Math.sin(t * 0.4 + j.y) * 14, jy = j.y - 30 + Math.sin(t * 1.1 + j.x) * 10; j.lx = jx; j.ly = jy; if (!vis(jx, jy)) continue; const col = ['255,120,200', '120,220,255', '190,150,255'][j.h], pul = 1 + Math.sin(t * 3 + j.x) * 0.08;
        Art.glowDot(c, jx, jy, 30, col, 0.5); c.strokeStyle = `rgba(${col},0.7)`; c.lineWidth = 1.5; c.beginPath(); for (let k = -2; k <= 2; k++) { c.moveTo(jx + k * 4, jy + 2); c.quadraticCurveTo(jx + k * 4 + Math.sin(t * 3 + k) * 4, jy + 12, jx + k * 4 + Math.sin(t * 3 + k + 1) * 3, jy + 20); } c.stroke();
        c.fillStyle = `rgba(${col},0.8)`; c.beginPath(); c.ellipse(jx, jy + 2, 11 * pul, 10 / pul, 0, Math.PI, 0); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(jx - 4, jy - 3, 3, 2, -0.4, 0, Math.PI * 2); c.fill(); } }
    // dunkle Höhle: leuchtende Kristalle an den Wänden (nur Schmuck, spenden ein wenig Licht)
    if (G.dark) { if (!G.glowCr || G.glowCr.lv !== G.lv) { G.glowCr = []; G.glowCr.lv = G.lv; for (let y = 1; y < G.H - 1; y++) for (let x = 1; x < G.W - 1; x++) { if (G.grid[y][x] !== '.' || ((x * 73 + y * 151) % 100) > 7) continue; const w = [[0, -1], [-1, 0], [1, 0]].find(([a, b2]) => G.grid[y + b2][x + a] === '#'); if (w) G.glowCr.push({ x: x * TILE + 24 + w[0] * 16, y: y * TILE + 24 + w[1] * 14 + (w[1] ? 0 : 8), h: (x * 37 + y) % 3 }); } }
      for (const k of G.glowCr) { if (!vis(k.x, k.y)) continue; const col = ['#5ff0ff', '#c58cff', '#7dffb0'][k.h], pulse = 0.75 + 0.25 * Math.sin(t * 2 + k.x * 0.1);
        Art.glowDot(c, k.x, k.y - 6, 26, ['95,240,255', '197,140,255', '125,255,176'][k.h], 0.5 * pulse);
        for (const [dx, hh, a] of [[-8, 16, -0.35], [0, 24, 0], [8, 13, 0.4]]) { c.save(); c.translate(k.x + dx, k.y); c.rotate(a); Art.poly(c, [[-4, 0], [0, -hh], [4, 0]], col, 'rgba(0,0,0,0.35)', 1); c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(-1, -hh * 0.7, 1, hh * 0.5); c.restore(); } } }
    if (G.portal) Art.portal(c, G.portal.x * TILE, G.portal.y * TILE, G.portal.open, t, G.goal);
    // wer im offenen Tor steht, wird von einem Funkel-Wirbel eingesogen (rein optisch, auf beiden PCs)
    if (G.portal && G.portal.open) { const qx = G.portal.x * TILE + 24, qy = G.portal.y * TILE + 40, inn = G.players.some(p => p.here && !p.down && U.dist(p.x, p.y, qx, qy) < 40);
      G.portIn = U.clamp((G.portIn || 0) + (inn ? dt * 1.6 : -dt * 3), 0, 1);
      if (G.portIn > 0) { const k = G.portIn; Art.glowDot(c, qx, qy - 20, 50 + k * 50, '255,240,160', 0.4 + k * 0.5);
        for (let i = 0; i < 10; i++) { const ph = (t * 1.4 + i / 10) % 1, a = i * 0.628 + ph * 6, r = (1 - ph) * 60 * (0.6 + k * 0.6); c.globalAlpha = Math.min(1, k * 2) * (0.4 + ph * 0.6); Art.star(c, qx + Math.cos(a) * r, qy - 20 + Math.sin(a) * r * 0.7, 4 + ph * 6, 1.8 + ph * 1.5, i % 2 ? '#fff6b0' : '#9ff'); }
        c.globalAlpha = 1; } }
    // Fußspuren im Schnee und im Sand (nur Bild, verblassen langsam)
    if (G.level.world === 'eis' || G.level.world === 'wueste' || G.level.world === 'pirat' || G.level.world === 'wald' || G.level.world === 'bonus') {
      G.steps = G.steps || []; const mudOnly = G.level.world === 'wald' || G.level.world === 'bonus';
      for (const p of G.players) if (p.here && !p.down && p.moving && !(p.jz > 0) && !(p.ride > 0) && (!mudOnly || (G.grid[Math.floor(p.y / TILE)] || [])[Math.floor(p.x / TILE)] === ',')) { p.stepT = (p.stepT || 0) - dt; if (p.stepT <= 0) { p.stepT = 0.16; p.stepS = -(p.stepS || 1); const a = Math.atan2(p.ay || 0, p.ax || p.fx || 1); G.steps.push({ x: p.x + Math.cos(a + Math.PI / 2) * 6 * p.stepS, y: p.y - 2 + Math.sin(a + Math.PI / 2) * 4 * p.stepS, a, t: 0 }); if (G.steps.length > 70) G.steps.shift(); } }
      const sc = G.level.world === 'eis' ? '90,120,170' : '120,80,30';
      G.steps = G.steps.filter(q => (q.t += dt) < 3);
      for (const q of G.steps) { c.fillStyle = `rgba(${sc},${0.3 * (1 - q.t / 3)})`; c.beginPath(); c.ellipse(q.x, q.y, 5, 3, q.a, 0, Math.PI * 2); c.fill(); }
    }
    // Sortierte Objekte (nach y)
    const list = [], list2 = [];
    // Eis-Welt: kleine Pinguine watscheln herum und weichen den Helden aus (nur Bild)
    // Wüste: ab und zu rollt ein Steppenläufer durchs Bild (nur Bild)
    if (G.level.world === 'wueste') { const per = 14, k = (G.time % per) / 6, n = Math.floor(G.time / per);
      if (k < 1) { const ty = camY + 120 + ((n * 137) % 280), x = camX - 40 + k * (VIEW_W + 80), y = ty + Math.abs(Math.sin(k * 18)) * -14; list.push([ty, () => { c.save(); c.fillStyle = 'rgba(0,0,0,0.15)'; c.beginPath(); c.ellipse(x, ty + 2, 13, 4, 0, 0, Math.PI * 2); c.fill(); c.translate(x, y - 18); c.rotate(k * 20); c.scale(1.4, 1.4); c.strokeStyle = "#a87a3a"; c.lineWidth = 1.8; for (let j = 0; j < 7; j++) { const a = j * 0.9; c.beginPath(); c.arc(Math.cos(a) * 3, Math.sin(a) * 3, 12 - (j % 3) * 2, a, a + 4); c.stroke(); } c.restore(); }]); } }
    // Wald: Frösche sitzen auf Seerosenblättern und springen ins Wasser, wenn ein Held kommt (nur Bild)
    if (G.level.world === 'wald' && !G.level.boss) { if (!G.frogs || G.frogs.lv !== G.lv) { G.frogs = []; G.frogs.lv = G.lv; for (let y = 1; y < G.H - 1; y++) for (let x = 1; x < G.W - 1; x++) if (G.grid[y][x] === '~' && (((x * 2654435761) ^ (y * 40503)) >>> 0) % 100 < 12 && G.frogs.length < 5 && !G.frogs.some(q => Math.abs(q.x - x * TILE) + Math.abs(q.y - y * TILE) < 240)) G.frogs.push({ x: x * TILE + 24, y: y * TILE + 28, hid: 0, sT: -9 }); }
      for (const q of G.frogs) { if (!vis(q.x, q.y)) continue; const near = G.players.some(p => p.here && Math.hypot(p.x - q.x, p.y - q.y) < 95);
        if (near && !q.hid) { q.hid = 1; q.sT = G.time; } else if (!near && q.hid && G.time - q.sT > 3) { q.hid = 0; q.sT = G.time; }
        list.push([q.y - 20, () => { const a = G.time - q.sT; c.save(); c.translate(q.x, q.y);
          c.fillStyle = '#3f9a3a'; c.beginPath(); c.ellipse(0, 0, 16, 9, 0, 0.35, Math.PI * 2); c.lineTo(0, 0); c.fill(); c.fillStyle = 'rgba(255,255,255,0.15)'; c.beginPath(); c.ellipse(-4, -2, 7, 3, 0, 0, Math.PI * 2); c.fill();
          if (a < 0.6) { const k = a / 0.6; c.strokeStyle = `rgba(255,255,255,${0.8 * (1 - k)})`; c.lineWidth = 2; c.beginPath(); c.ellipse(q.hid ? 10 : 0, 2, 6 + k * 18, (6 + k * 18) * 0.4, 0, 0, Math.PI * 2); c.stroke(); }
          let fy = 0, fx = 0, show = !q.hid; if (q.hid && a < 0.35) { const k = a / 0.35; fx = k * 14; fy = -Math.sin(k * Math.PI) * 18; show = true; } else if (!q.hid && a < 0.35) { const k = a / 0.35; fy = -Math.sin(k * Math.PI) * 12; }
          if (show) { const br = Math.sin(t * 3 + q.x) * 0.6; c.translate(fx, fy - 4);
            c.fillStyle = '#58c04a'; c.beginPath(); c.ellipse(0, 0, 9, 7 + br * 0.4, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = '#3f9a3a'; c.beginPath(); c.ellipse(-8, 3, 4, 3, 0.4, 0, Math.PI * 2); c.ellipse(8, 3, 4, 3, -0.4, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#e8f5c8'; c.beginPath(); c.ellipse(0, 3, 5.5, 3.5, 0, 0, Math.PI * 2); c.fill();
            for (const sd of [-1, 1]) { Art.circle(c, sd * 4.5, -6, 3.6, '#58c04a'); Art.circle(c, sd * 4.5, -6.5, 2.4, '#fff'); Art.circle(c, sd * 4.5, -6.5, 1.3, '#111'); }
            c.strokeStyle = '#2a6a26'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, -1, 3, 0.3, Math.PI - 0.3); c.stroke(); }
          c.restore(); }]); } }
    // dunkle Höhlen: Fledermäuse hängen unter der Decke und flattern davon, wenn ein Held kommt (nur Bild)
    if (G.dark && G.level.world !== 'meer') { if (!G.bats || G.bats.lv !== G.lv) { G.bats = []; G.bats.lv = G.lv; for (let y = 1; y < G.H - 1; y++) for (let x = 1; x < G.W - 1; x++) if (G.grid[y][x] === '#' && G.grid[y + 1][x] === '.' && (((x * 2246822519) ^ (y * 3266489917)) >>> 0) % 100 < 10 && G.bats.length < 8 && !G.bats.some(q => Math.abs(q.x - x * TILE) + Math.abs(q.y - y * TILE) < 260)) G.bats.push({ x: x * TILE + 24, y: y * TILE + TILE + 2, fly: -99, s: (x % 2) ? 1 : -1 }); }
      for (const q of G.bats) { const a = G.time - q.fly; if (a > 8 && G.players.some(p => p.here && Math.hypot(p.x - q.x, p.y - q.y) < 110)) { q.fly = G.time; }
        const fl = a < 2.2; if (a >= 2.2 && a < 8) continue; let bx = q.x, by = q.y; if (fl) { bx += q.s * (a * 120 + Math.sin(a * 6) * 30); by += -a * 90 + Math.sin(a * 9) * 14; }
        if (!vis(bx, by)) continue;
        list2.push(() => { c.save(); c.translate(bx, by); c.fillStyle = '#4e3d66';
          if (!fl) { const sw = Math.sin(t * 1.5 + q.x) * 0.08; c.rotate(sw); c.beginPath(); c.ellipse(0, 9, 5.5, 9, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#4e3d66'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-2, 0); c.lineTo(-2, -2); c.moveTo(2, 0); c.lineTo(2, -2); c.stroke(); Art.circle(c, -2, 13, 1.2, '#ff5a5a'); Art.circle(c, 2, 13, 1.2, '#ff5a5a'); }
          else { const w = Math.sin(t * 28) ; c.beginPath(); c.ellipse(0, 0, 5, 6, 0, 0, Math.PI * 2); c.fill(); for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(0, -2); c.quadraticCurveTo(sd * 10, -8 - w * 8, sd * 18, -2 - w * 10); c.lineTo(sd * 14, 2 - w * 4); c.lineTo(sd * 9, 0); c.lineTo(sd * 5, 4); c.closePath(); c.fill(); } Art.circle(c, -2, -1, 1.2, '#ff5a5a'); Art.circle(c, 2, -1, 1.2, '#ff5a5a'); }
          c.restore(); }); } }
    const crit = G.level.world === 'eis' ? 'peng' : G.level.world === 'pirat' ? 'crab' : G.level.world === 'wolken' ? 'sheep' : G.level.world === 'tempel' ? 'gecko' : G.level.world === 'lava' && !G.dark ? 'sala' : null;
    if (crit && !G.level.boss) { if (!G.peng || G.peng.lv !== G.lv) { G.peng = []; G.peng.lv = G.lv; for (let y = 1; y < G.H - 1; y++) for (let x = 1; x < G.W - 1; x++) if (G.grid[y][x] === '.' && G.grid[y][x - 1] === '.' && G.grid[y][x + 1] === '.' && (((x * 73856093) ^ (y * 19349663)) >>> 0) % 100 < 4 && G.peng.length < 6 && !G.peng.some(q => Math.abs(q.hx - x * TILE) + Math.abs(q.hy - y * TILE) < 300)) G.peng.push({ hx: x * TILE + 24, hy: y * TILE + 34, x: x * TILE + 24, y: y * TILE + 34, f: 1, mv: 0 }); }
      for (const q of G.peng) { let nx = 0, ny = 0; for (const p of G.players) if (p.here && Math.hypot(p.x - q.x, p.y - q.y) < 80) { nx += q.x - p.x; ny += q.y - p.y; }
        const d = Math.hypot(nx, ny); let vx = 0, vy = 0; if (d > 0) { vx = nx / d * 90; vy = ny / d * 90; } else if (Math.hypot(q.hx - q.x, q.hy - q.y) > 4) { const a = Math.atan2(q.hy - q.y, q.hx - q.x); vx = Math.cos(a) * 30; vy = Math.sin(a) * 30; }
        const ox = q.x + vx * dt, oy = q.y + vy * dt; if (Math.hypot(ox - q.hx, oy - q.hy) < 70 && isFree(ox, oy)) { q.x = ox; q.y = oy; } q.mv = vx || vy ? 1 : 0; if (Math.abs(vx) > 1) q.f = vx > 0 ? 1 : -1;
        if (!vis(q.x, q.y)) continue;
        if (crit === 'gecko' || crit === 'sala') { const sa = crit === 'sala', cB = sa ? '#3a2a32' : '#f59a3a', cL = sa ? '#4a3038' : '#e8862a', cS = sa ? '#ffd23f' : '#c0601a'; list.push([q.y, () => { const wg = q.mv ? Math.sin(t * 20) : 0; c.save(); c.translate(q.x, q.y - 4); c.scale(q.f, 1); c.fillStyle = 'rgba(0,0,0,0.15)'; c.beginPath(); c.ellipse(0, 5, 14, 3.5, 0, 0, Math.PI * 2); c.fill();
          c.strokeStyle = cL; c.lineCap = 'round'; c.lineWidth = 3; c.beginPath(); for (const [lx, sd] of [[5, -1], [5, 1], [-6, -1], [-6, 1]]) { const ph = (lx > 0 ? 1 : -1) * sd * wg; c.moveTo(lx, 0); c.lineTo(lx + 4 + ph * 3, sd * 6); } c.stroke();
          c.lineWidth = 3.5; c.beginPath(); c.moveTo(-8, 0); c.quadraticCurveTo(-16, -2 + wg * 3, -18, 4); c.quadraticCurveTo(-19, 8, -15, 7); c.stroke(); c.lineCap = 'butt';
          c.fillStyle = cB; c.beginPath(); c.ellipse(0, 0, 10, 4.5, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(11, -0.5, 5, 4, 0, 0, Math.PI * 2); c.fill();
          for (const dx of [-5, 0, 5]) Art.circle(c, dx, -1, sa ? 1.8 : 1.3, cS); Art.circle(c, 12.5, -3, 1.8, '#fff'); Art.circle(c, 13, -3, 1, '#111'); c.restore(); }]); continue; }
        if (crit === 'sheep') { list.push([q.y, () => { const hop = q.mv ? Math.abs(Math.sin(t * 12)) * 5 : 0, ch = q.mv ? 0 : Math.sin(t * 5 + q.hx) * 1.2; c.save(); c.translate(q.x, q.y); c.fillStyle = 'rgba(80,100,160,0.18)'; c.beginPath(); c.ellipse(0, 2, 15, 5, 0, 0, Math.PI * 2); c.fill();
          c.translate(0, -hop); c.scale(q.f, 1); c.fillStyle = '#3a3550'; for (const lx of [-8, -3, 4, 9]) c.fillRect(lx - 1.5, -8, 3, 8 + (q.mv && lx % 2 ? Math.sin(t * 12) * 1.5 : 0));
          for (const [dx, dy, r] of [[-8, -16, 8], [0, -19, 9], [8, -16, 8], [-4, -11, 8], [5, -11, 8]]) Art.circle(c, dx, dy, r, '#ffffff', '#c9d4f0', 1.5); for (const [dx, dy, r] of [[-8, -16, 6.5], [0, -19, 7.5], [8, -16, 6.5], [-4, -11, 6.5], [5, -11, 6.5]]) Art.circle(c, dx, dy, r, '#ffffff');
          c.fillStyle = '#3a3550'; c.beginPath(); c.ellipse(14, -16 + ch, 5.5, 7, 0.3, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(10, -21 + ch, 3, 1.6, -0.6, 0, Math.PI * 2); c.fill();
          Art.circle(c, 15.5, -18 + ch, 1.8, '#fff'); Art.circle(c, 16, -18 + ch, 0.9, '#111'); Art.circle(c, 12, -25 + ch, 3, '#fff'); c.restore(); }]); continue; }
        if (crit === 'crab') { list.push([q.y, () => { const sw = q.mv ? Math.sin(t * 22) : 0; c.save(); c.translate(q.x, q.y - (q.mv ? Math.abs(sw) * 1.5 : 0)); c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.ellipse(0, 2, 13, 4, 0, 0, Math.PI * 2); c.fill();
          c.strokeStyle = '#b02a1a'; c.lineWidth = 2; c.beginPath(); for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { const lx = sd * (6 + k * 3); c.moveTo(lx, -6); c.lineTo(lx + sd * 5, 0 + (k % 2 ? sw : -sw) * 2); } c.stroke();
          c.fillStyle = '#e8442a'; c.beginPath(); c.ellipse(0, -8, 12, 7, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = 'rgba(255,255,255,0.25)'; c.beginPath(); c.ellipse(-3, -11, 5, 2.2, 0, 0, Math.PI * 2); c.fill();
          for (const sd of [-1, 1]) { const cl = Math.sin(t * 4 + q.hx + sd) * 0.3; c.save(); c.translate(sd * 13, -12); c.rotate(sd * (0.4 + cl)); c.fillStyle = '#e8442a'; c.beginPath(); c.ellipse(0, -4, 4.5, 6, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = '#f5e6c8'; c.beginPath(); c.moveTo(0, -10); c.lineTo(sd * 2, -4); c.lineTo(0, -2); c.fill(); c.restore(); }
          c.strokeStyle = '#b02a1a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-3, -13); c.lineTo(-4, -19); c.moveTo(3, -13); c.lineTo(4, -19); c.stroke(); Art.circle(c, -4, -20, 2.4, '#fff'); Art.circle(c, 4, -20, 2.4, '#fff'); Art.circle(c, -4, -20.5, 1.2, '#111'); Art.circle(c, 4, -20.5, 1.2, '#111'); c.restore(); }]); continue; }
        const ice = q.mv && (G.grid[Math.floor(q.y / TILE)] || [])[Math.floor(q.x / TILE)] === 'i'; list.push([q.y, () => { const w = ice ? q.f * 1.35 : q.mv ? Math.sin(t * 16) * 0.22 : Math.sin(t * 2 + q.hx) * 0.05, hop = ice ? -8 : q.mv ? Math.abs(Math.sin(t * 16)) * 3 : 0; c.save(); c.translate(q.x, q.y); c.fillStyle = "rgba(0,0,0,0.18)"; c.beginPath(); c.ellipse(0, 1, 11, 4, 0, 0, Math.PI * 2); c.fill();
          c.translate(0, -hop); c.rotate(w); c.scale(q.f * 1.25, 1.25);
          c.fillStyle = '#ff9a1a'; c.beginPath(); c.ellipse(-5, 0, 5, 2.5, 0, 0, Math.PI * 2); c.ellipse(5, 0, 5, 2.5, 0, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#25304a'; c.beginPath(); c.ellipse(0, -14, 11, 15, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(2, -11, 7, 11, 0, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#25304a'; c.beginPath(); c.ellipse(-9, -12, 3.5, 9, 0.3 + (q.mv ? Math.sin(t * 16) * 0.4 : 0), 0, Math.PI * 2); c.fill();
          Art.circle(c, 4, -22, 2.4, '#fff'); Art.circle(c, 4.8, -22, 1.3, '#111'); c.fillStyle = '#ff9a1a'; c.beginPath(); c.moveTo(8, -20); c.lineTo(15, -18); c.lineTo(8, -16); c.fill(); c.restore(); }]); } }
    for (const [k, hp] of G.cracks) { const x = k % 1000, y = Math.floor(k / 1000); if (vis(x * TILE, y * TILE)) list.push([y * TILE + 44, () => Art.crack(c, x * TILE, y * TILE, hp, t)]); }
    for (const k of G.bushes.keys()) { const x = k % 1000, y = Math.floor(k / 1000); if (vis(x * TILE, y * TILE)) {
      // Busch wackelt, wenn ein Held daneben läuft
      const near = G.players.some(p => p.here && p.moving && Math.abs(p.x - x * TILE - 24) < 46 && Math.abs(p.y - y * TILE - 40) < 40), wob = near ? Math.sin(t * 22 + x) * 0.07 : 0;
      list.push([y * TILE + 44, () => { if (wob) { c.save(); c.translate(x * TILE + 24, y * TILE + 44); c.rotate(wob); c.translate(-(x * TILE + 24), -(y * TILE + 44)); Art.bush(c, x * TILE, y * TILE, LEVELS[G.lv].world); c.restore(); } else Art.bush(c, x * TILE, y * TILE, LEVELS[G.lv].world); }]); } }
    for (const d of G.doors) if (vis(d.x * TILE, d.y * TILE)) list.push([d.y * TILE + (G.doorOpen ? 0 : 46), () => Art.door(c, d.x * TILE, d.y * TILE, G.doorOpen, t)]);
    for (const g of G.gates) if (vis(g.x * TILE, g.y * TILE)) list.push([g.y * TILE + (G.gatesOpen ? 0 : 46), () => Art.gate(c, g.x * TILE, g.y * TILE, G.gatesOpen, t)]);
    for (const cg of G.cages.values()) if (vis(cg.x * TILE, cg.y * TILE)) list.push([cg.y * TILE + 46, () => Art.cage(c, cg.x * TILE, cg.y * TILE, cg.hp, t, cg.animal)]);
    for (const q of G.switches) if (vis(q.x * TILE, q.y * TILE)) list.push([q.y * TILE + 46, () => Art.colorSwitch(c, q.x * TILE, q.y * TILE, G.redUp, t)]);
    for (const q of G.levers) if (vis(q.x * TILE, q.y * TILE)) list.push([q.y * TILE + 46, () => Art.lever(c, q.x * TILE, q.y * TILE, G.bridgeOn, t)]);
    for (const b of G.iceblocks.values()) if (vis(b.x * TILE, b.y * TILE)) list.push([b.y * TILE + 46, () => Art.iceblock(c, b.x * TILE, b.y * TILE, t)]);
    for (const r of G.rocks.values()) { r.ox = U.lerp(r.ox || 0, 0, Math.min(1, dt * 12)); list.push([r.y * TILE + 46, () => Art.rock(c, r.x * TILE, r.y * TILE, t)]); }
    for (const v of G.vents) if (ventFire(v) && vis(v.x * TILE, v.y * TILE)) list.push([v.y * TILE + 47, () => Art.flame(c, v.x * TILE, v.y * TILE, t)]);
    for (const f of G.flags) if (vis(f.x * TILE, f.y * TILE)) list.push([f.y * TILE + 46, () => Art.flag(c, f.x * TILE, f.y * TILE, f.on, t)]);
    for (const it of G.items) if (vis(it.x, it.y)) list.push([it.y, () => Art.item(c, it, t)]);
    for (const q of G.torches) if (vis(q.x * TILE, q.y * TILE)) list.push([q.y * TILE + 46, () => q.target ? Art.target(c, q.x * TILE, q.y * TILE, q.lit, t) : Art.torch(c, q.x * TILE, q.y * TILE, q.lit, t)]);
    // Rußfleck am Boden, wo ein Roboter zerplatzt ist (verblasst langsam)
    if (G.scorch && G.scorch.length) { G.scorch = G.scorch.filter(q => (q.t += dt) < 4); for (const q of G.scorch) { if (!vis(q.x, q.y)) continue; c.globalAlpha = 0.3 * Math.min(1, (4 - q.t) / 1.5); c.fillStyle = '#1a1a1a'; c.beginPath(); c.ellipse(q.x, q.y, q.r, q.r * 0.45, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = '#333'; for (let k = 0; k < 4; k++) { const a = q.a + k * 1.6; c.beginPath(); c.ellipse(q.x + Math.cos(a) * q.r, q.y + Math.sin(a) * q.r * 0.45, 4, 2, a, 0, Math.PI * 2); c.fill(); } } c.globalAlpha = 1; }
    const petSh = []; // Schatten der Baby-Dinos werden gesammelt und in einem Rutsch gezeichnet (schneller)
    for (const h of G.herd || []) if (vis(h.x, h.y)) { petSh.push(h.x, h.y); list.push([h.y, () => { Art.pet(c, h.x, h.y, h.kind, t + (h.x % 7), h.mv, true); Art.heartShape(c, h.x, h.y - 46 + Math.sin(t * 6 + h.x) * 3, 7, '#ff3d6e'); }]); }
    if (G.simon) list.push([G.simon.y * TILE + 46, () => Art.simonCrystal(c, G.simon.x * TILE, G.simon.y * TILE, G.simon.cur, G.simon.ok, t)]);
    if (G.ball) list.push([G.ball.y + 14, () => Art.ball(c, G.ball, t)]);
    if (G.guard) list.push([G.guard.y, () => Art.mama(c, G.guard, t)]);
    // besiegter Boss wird lieb: schrumpft, hüpft fröhlich und verteilt Herzchen
    if (G.friendBoss) { const [bt, bx, by, bt0] = G.friendBoss, k = U.clamp((G.time - bt0) / 1.2, 0, 1), sc = 1 - k * 0.5, hop = k >= 1 ? Math.abs(Math.sin(G.time * 4)) * 14 : 0;
      list.push([by, () => { c.save(); c.translate(bx, by - hop); if (k < 1) c.rotate(Math.sin(k * 25) * 0.15 * (1 - k)); c.scale(sc, sc); try { Art.enemy(c, { type: bt, x: 0, y: 0, z: 0, fx: Math.sin(G.time * 0.8) > 0 ? 1 : -1, dirx: 1, diry: 0, id: 3, hp: 1, maxHp: 1, state: 'walk', hurt: 0, rage: 0, r: 40, met: true }, t); } catch (e) {} c.restore();
        if (k >= 1) for (let i = 0; i < 3; i++) { const ph = (G.time * 0.7 + i / 3) % 1; c.globalAlpha = 1 - ph; Art.heartShape(c, bx + Math.sin(ph * 6 + i) * 30, by - 110 - ph * 60, 10, '#ff3d6e', '#fff'); } c.globalAlpha = 1; }]); }
    if (G.nest && G.goal === 'fossil') list.push([G.nest.y * TILE + 60, () => Art.museum(c, G.nest.x * TILE, G.nest.y * TILE, G.delivered, G.eggTotal, G.goalDone, t)]);
    for (const [k, hp] of G.digs || []) { const x = k % 1000, y = Math.floor(k / 1000); if (vis(x * TILE, y * TILE)) list.push([y * TILE + 30, () => Art.dig(c, x * TILE, y * TILE, hp, t)]); }
    if (G.nest && G.goal === 'treasure') list.push([G.nest.y * TILE + 60, () => Art.ship(c, G.nest.x * TILE, G.nest.y * TILE, G.delivered, G.eggTotal, G.goalDone, t)]);
    if (G.nest && G.goal === 'parts') list.push([G.nest.y * TILE + 44, () => Art.rocket(c, G.nest.x * TILE, G.nest.y * TILE, G.delivered, G.eggTotal, G.goalDone, G.goalDoneT, t)]);
    for (const p of G.players) if (p.here && p.carry) list.push([p.y + 0.5, () => Art.carried(c, p, t)]);
    for (const e of G.enemies) {
      // neu auftauchende Gegner: Leuchtring am Boden und kurzes Hineinwachsen
      if (!G.seenE) G.seenE = new Map(); if (!G.seenE.has(e.id)) G.seenE.set(e.id, G.time); const age = G.time - G.seenE.get(e.id), late = G.seenE.get(e.id) - (G.loadT || 0) > 1.5;
      if (!vis(e.x, e.y)) continue;
      // fahrende Kasten-Roboter pusten kleine Abgas-Wölkchen
      if (e.type === 'schrottbot' || e.type === 'panzerbot') { const pv = (G.ePrev || (G.ePrev = new Map())).get(e.id), mvx = pv ? e.x - pv[0] : 0, mvy = pv ? e.y - pv[1] : 0; G.ePrev.set(e.id, [e.x, e.y]);
        const sp = Math.hypot(mvx, mvy); if (sp > 0.3 && sp < 20) { const ux = mvx / sp, uy = mvy / sp; list.push([e.y - 1, () => { for (let k = 0; k < 3; k++) { const ph = (G.time * 2.2 + k / 3 + e.id * 0.13) % 1; c.globalAlpha = 0.7 * (1 - ph); Art.circle(c, e.x - ux * (16 + ph * 22) + Math.sin(ph * 9 + e.id) * 3, e.y - 14 - uy * (10 + ph * 16) - ph * 16, 3.5 + ph * 7, '#858b96'); } c.globalAlpha = 1; }]); } }
      if (late && age < 0.5) { const k = age / 0.5; list.push([e.y, () => { c.strokeStyle = `rgba(200,120,255,${1 - k})`; c.lineWidth = 4; c.beginPath(); c.ellipse(e.x, e.y, 14 + k * 40, (14 + k * 40) * 0.38, 0, 0, Math.PI * 2); c.stroke(); const sc = 0.3 + 0.7 * Math.min(1, k * 1.4); c.save(); c.translate(e.x, e.y); c.scale(sc, sc); c.translate(-e.x, -e.y); Art.enemy(c, e, t); c.restore(); }]); }
      else list.push([e.y, () => { const h = e.hurt > 0 ? Math.min(1, e.hurt / 0.2) : 0; if (h > 0.05 && !ENEMY_DEF[e.type].boss) { c.save(); c.translate(e.x, e.y); c.scale(1 + h * 0.18, 1 - h * 0.14); c.translate(-e.x, -e.y); Art.enemy(c, e, t); c.restore(); } else Art.enemy(c, e, t); }]); } // getroffene Gegner werden kurz gestaucht
    for (const p of G.players) if (p.here) list.push([p.y, () => { Input.markHero(p.idx, c, p.x, p.y - 28 - (p.jz || 0)); if (p.jz > 2) Art.shadow(c, p.x, p.y, 14); const rw = G.grid[Math.floor((p.y - 6) / TILE)], sand = rw && rw[Math.floor(p.x / TILE)] === ';' && !(p.jz > 0) && !(p.ride > 0 && p.rideKind === 'fly'); if (sand) { c.save(); c.beginPath(); c.rect(p.x - 80, p.y - 200, 160, 192); c.clip(); Art.hero(c, p.x, p.y + 8, p, t); c.restore(); c.fillStyle = '#b8884a'; c.beginPath(); c.ellipse(p.x, p.y - 8, 22, 6, 0, 0, Math.PI * 2); c.fill(); } else {
        // Eis-Welt: Held spiegelt sich schwach im glatten Boden
        if (G.level.world === 'eis' && !p.down && !(p.jz > 2) && !window.LOWFX) { c.save(); c.globalAlpha = 0.18; c.translate(p.x, p.y); c.scale(1, -0.6); c.translate(-p.x, -p.y); Art.hero(c, p.x, p.y, p, t); c.restore(); }
        // umgefallen: Sternchen kreisen über dem Kopf
        // wer lange stillsteht, summt ein Liedchen: kleine Noten steigen auf
        { const k = p.idx, lp = (G.idleP || (G.idleP = {}))[k]; if (!lp || Math.abs(lp.x - p.x) + Math.abs(lp.y - p.y) > 2 || p.atkT > 0) G.idleP[k] = { x: p.x, y: p.y, t: G.time };
          const it = G.time - G.idleP[k].t; if (it > 9 && !p.down && !G.won) list2.push(() => { c.textAlign = 'center'; for (let i = 0; i < 3; i++) { const ph = (G.time * 0.5 + i / 3) % 1; c.globalAlpha = Math.min(1, (it - 9) * 2) * Math.sin(ph * Math.PI); c.font = `bold ${14 + ph * 10}px sans-serif`; c.lineWidth = 3; c.strokeStyle = '#fff'; const nt = i % 2 ? '♪' : '♫', nx = p.x + 16 + ph * 18 + Math.sin(ph * 6) * 6, ny = p.y - 56 - ph * 36; c.strokeText(nt, nx, ny); c.fillStyle = p.idx ? '#ff9a1a' : '#1aa8d8'; c.fillText(nt, nx, ny); } c.globalAlpha = 1; }); }
        if (p.down) list2.push(() => { for (let i = 0; i < 3; i++) { const a = G.time * 4 + i * 2.09; Art.star(c, p.x + Math.cos(a) * 22, p.y - 46 + Math.sin(a) * 6, 6, 2.6, '#ffe066', '#a07800'); } });
        // farbiger Ring unter jedem Helden: so sieht man sofort, wer wer ist (auch bei gleichem Helden)
        if (!p.down) { c.globalAlpha = 0.75; c.strokeStyle = p.idx === 1 ? '#ffb02e' : '#4de3ff'; c.lineWidth = 3; c.beginPath(); c.ellipse(p.x, p.y, 20, 7, 0, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1; }
        // Sprung: in der Luft etwas gestreckt, beim Landen kurz platt gedrückt
        const was = p.jzPrev || 0; p.jzPrev = p.jz || 0; if (was > 4 && !(p.jz > 0)) p.landT = G.time;
        // Tor geht auf: die Helden machen kleine Freudensprünge
        if (G.portal && G.portal.open && !G.portSeen) { G.portSeen = true; G.joyT = G.time; } if (!(G.portal && G.portal.open)) G.portSeen = false;
        const jk = G.time - (G.joyT == null ? -9 : G.joyT), joy = jk < 1.2 && !p.down && !(p.jz > 0) ? Math.abs(Math.sin(jk * Math.PI * 2.5)) * 16 * (1 - jk / 1.2) : 0;
        if (joy > 0.5) { c.save(); c.translate(0, -joy); Art.hero(c, p.x, p.y, p, t); c.restore(); if (jk < 0.9) for (let i = 0; i < 3; i++) { const a = G.time * 3 + i * 2.1 + p.idx; Art.star(c, p.x + Math.cos(a) * 26, p.y - 70 - joy + Math.sin(a) * 8, 5, 2, '#ffe066', '#b07800'); } return; }
        // Treffer: Held zuckt kurz zusammen (Herz verloren)
        if (p.hpSeen != null && p.hp < p.hpSeen) p.hitT = G.time; p.hpSeen = p.hp;
        const hk = G.time - (p.hitT == null ? -9 : p.hitT), hsq = hk < 0.22 ? -Math.sin(hk / 0.22 * Math.PI) * 0.16 : 0;
        const lk = G.time - (p.landT == null ? -9 : p.landT), sq = (lk < 0.25 ? Math.sin(lk / 0.25 * Math.PI) * 0.22 : p.jz > 2 ? -0.07 : 0) + hsq;
        if (sq) { c.save(); c.translate(p.x, p.y - (p.jz || 0)); c.scale(1 + sq, 1 - sq); c.translate(-p.x, -(p.y - (p.jz || 0))); Art.hero(c, p.x, p.y - (p.jz || 0), p, t); c.restore(); }
        else if (p.ultT > 0 && p.hero === 'rex') { const el = (p.ultLen || 2.2) - p.ultT, g = 1 + 0.6 * Math.min(1, el * 4, p.ultT * 4), by = p.y - (p.jz || 0); c.save(); c.translate(p.x, by); c.scale(g, g); c.translate(-p.x, -by); Art.hero(c, p.x, by, p, t); c.restore(); }
        else Art.hero(c, p.x, p.y - (p.jz || 0), p, t); } }]);
    for (const p of G.players) if (p.here && p.ultT > 0) { if (p.hero === 'rex') p.atkT = Math.max(p.atkT, 0.55); list.push([p.y - 2, () => drawUlt(c, p, t, 0)]); list.push([p.y + 40, () => drawUlt(c, p, t, 1)]); }
    for (const r of G.rollers) if (vis(r.x * TILE, r.y * TILE)) { const gl = (G.time + r.ph) % 3.4 > 2.6; list.push([r.y * TILE + 46, () => Art.stoneHead(c, r.x * TILE, r.y * TILE, r.d, gl, t)]); }
    if (G.level.theme === 'wolken') for (let y = Math.max(0, Math.floor(camY / TILE) - 1); y <= Math.min(G.H - 1, Math.floor((camY + VIEW_H) / TILE) + 1); y++) for (let x = Math.max(0, Math.floor(camX / TILE) - 1); x <= Math.min(G.W - 1, Math.floor((camX + VIEW_W) / TILE) + 1); x++) if (G.grid[y][x] === '@') { const h = G.padHit, sq = h && h.x === x && h.y === y ? Math.max(0, 1 - (G.time - h.t) * 4) : 0; list.push([y * TILE + 30, () => Art.jumpPad(c, x * TILE, y * TILE, t, sq)]); }
    // gerettete Dino-Babys laufen hinterher (nur Bild, jeder PC rechnet das selbst)
    G.trails = G.trails || [[], []];
    // Babys laufen wie bei Snake in einer langen Reihe hinter ihrem Helden her (jedes neue hängt sich hinten an)
    chainFix(); const GAP = 4; // Spurpunkte (je ~6 px) zwischen zwei Babys
    G.players.forEach((p, i) => {
      const ch = G.chain[i] || '', nP = Math.min(ch.length, 90), trailMax = 10 + (nP + 12) * GAP;
      const tr = G.trails[i], last = tr[0];
      if (!last || U.dist(last[0], last[1], p.x, p.y) > 300) tr.length = 0;
      if (!tr.length || U.dist(tr[0][0], tr[0][1], p.x, p.y) > 6) { tr.unshift([p.x, p.y]); if (tr.length > trailMax) tr.length = trailMax; }
      if (!p.here || p.down) return;
      // steht der Held still, setzen sich die Babys im Kreis um ihn und tanzen
      G.idle = G.idle || [0, 0]; G.idleF = G.idleF || [0, 0];
      G.idle[i] = p.moving || p.atkT > 0 ? 0 : G.idle[i] + Math.min(dt, 0.1); G.idleF[i] = U.clamp(G.idleF[i] + (G.idle[i] > 2.5 ? 1.2 : -3) * Math.min(dt, 0.1), 0, 1);
      const fI = G.idleF[i] * G.idleF[i] * (3 - 2 * G.idleF[i]), mine = nP, back = -(p.fx || 1);
      const hOff = (G.herd || []).filter(h => h.owner === i).length; // Herden-Babys laufen ganz vorne, die Schlange hängt dahinter
      for (let m = 0; m < nP; m++) {
        const idx = 6 + (m + hOff) * GAP; let x, y;
        if (idx < tr.length) { x = tr[idx][0]; y = tr[idx][1]; }
        else { const e = tr[tr.length - 1] || [p.x, p.y]; x = e[0] + back * (idx - tr.length + 1) * 6; y = e[1]; } // Spur noch zu kurz: hinten anreihen
        let dance = 0;
        if (fI > 0) { const ring = m < 10 ? 0 : m < 26 ? 1 : 2, inRing = ring === 0 ? m : ring === 1 ? m - 10 : m - 26, cnt = ring === 0 ? Math.min(10, mine) : ring === 1 ? Math.min(16, mine - 10) : Math.max(1, mine - 26), a = inRing / cnt * Math.PI * 2 + G.time * 0.4 * (ring % 2 ? -1 : 1), rr = 58 + ring * 34;
          x += (p.x + Math.cos(a) * rr - x) * fI; y += (p.y + Math.sin(a) * rr * 0.55 - y) * fI; dance = fI; }
        const k = m * 2 + i, kind = KNAME[ch[m]] || 'baby';
        const moving = p.moving || (dance > 0.3 && dance < 0.99), chT = G.cheer && G.cheer[i] != null ? G.time - G.cheer[i] : 9;
        const jy = chT < 1.4 ? Math.abs(Math.sin(chT * 9 + k)) * 18 : dance > 0.99 ? Math.abs(Math.sin(G.time * 5 + k * 0.7)) * 10 : 0;
        petSh.push(x, y - jy); list.push([y, () => { Art.pet(c, x, y - jy, kind, t + k * 0.37, moving, true); if (p.hat && p.hat !== 'none' && p.hat !== 'babydino') Art.hatSmall(c, p.hat, x + 2, y - jy - 30 - (moving ? Math.abs(Math.sin((t + k * 0.37) * 12)) * 6 : 0)); if (chT < 1.4 && k % 4 === 0) Art.heartShape(c, x, y - 44 - jy, 6, '#ff3d6e'); }]);
      }
    });
    // Staub-Wölkchen unter laufenden Helden (nur Bild)
    G.dust = G.dust || [];
    for (const p of G.players) if (p.here && !p.down && p.moving && !(p.jz > 0) && !(p.ride > 0 && p.rideKind === 'fly')) { p.dustT = (p.dustT || 0) - dt; if (p.dustT <= 0) { p.dustT = 0.11; G.dust.push({ x: p.x - (p.fx || 1) * 10 + U.rand(-4, 4), y: p.y - 2, t: 0 }); } }
    const dcol = { eis: '255,255,255', wolken: '255,255,255', meer: '220,240,255', wueste: '230,200,140', lava: '120,100,90', weltall: '180,180,220' }[G.level.world] || '210,190,150';
    G.dust = G.dust.filter(q => (q.t += dt) < 0.45);
    for (const q of G.dust) { const k = q.t / 0.45; c.fillStyle = `rgba(${dcol},${0.55 * (1 - k)})`; c.beginPath(); c.arc(q.x, q.y - k * 8, 4 + k * 8, 0, Math.PI * 2); c.fill(); }
    list.sort((a, b) => a[0] - b[0]);
    if (petSh.length) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); for (let i = 0; i < petSh.length; i += 2) { c.moveTo(petSh[i] + 9, petSh[i + 1]); c.ellipse(petSh[i], petSh[i + 1], 9, 9 * 0.35, 0, 0, Math.PI * 2); } c.fill(); }
    for (const [, fn] of list) fn();
    for (const fn of list2) fn();
    // Schüsse
    const TRAIL = { tinte: '120,60,180', plasma: '110,255,140', efeuer: '255,80,20', schnee: '200,230,255', kugel: '60,60,60' };
    for (const s of G.shots) {
      // kleiner Schweif hinter runden Geschossen
      if (s.kind !== 'laser' && s.kind !== 'stein' && s.kind !== 'zapfen' && (s.vx || s.vy)) { const col = TRAIL[s.kind] || '255,150,40'; for (let k = 1; k <= 3; k++) { c.fillStyle = `rgba(${col},${0.32 - k * 0.09})`; c.beginPath(); c.arc(s.x - s.vx * 0.022 * k, s.y - s.vy * 0.022 * k, 10 - k * 2, 0, Math.PI * 2); c.fill(); } }
      if (s.kind === 'laser') { c.strokeStyle = '#4ff'; c.lineWidth = 6; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); }
      else if (s.kind === 'schnee') { Art.circle(c, s.x, s.y, 10, '#fff', '#9cc8ff', 2); }
      else if (s.kind === 'zapfen') { c.fillStyle = '#bfe6ff'; c.beginPath(); c.moveTo(s.x - 8, s.y - 20); c.lineTo(s.x + 8, s.y - 20); c.lineTo(s.x, s.y + 14); c.closePath(); c.fill(); c.strokeStyle = '#6aa8e0'; c.lineWidth = 2; c.stroke(); }
      else if (s.kind === 'tinte') { Art.circle(c, s.x, s.y, 12, 'rgba(90,40,140,0.9)', '#201030', 2); Art.circle(c, s.x - 3, s.y - 3, 4, 'rgba(255,255,255,0.5)'); }
      else if (s.kind === 'plasma') { Art.circle(c, s.x, s.y, 11, 'rgba(110,255,140,0.85)', '#063', 2); Art.circle(c, s.x, s.y, 5, '#efe'); }
      else if (s.kind === 'kugel') { Art.circle(c, s.x, s.y, 10, '#2a2a2a', '#000', 2); Art.circle(c, s.x - 3, s.y - 3, 3, 'rgba(255,255,255,0.4)'); }
      else if (s.kind === 'stein') Art.boulder(c, s.x, s.y + 16, t, s.vx || s.vy);
      else if (s.kind === 'efeuer') { Art.circle(c, s.x, s.y, 13, 'rgba(255,60,20,0.85)', '#600', 2); Art.circle(c, s.x, s.y, 6, '#ffd23f'); }
      else { Art.circle(c, s.x, s.y, 10, 'rgba(255,140,26,0.8)'); Art.circle(c, s.x, s.y, 5, '#ffe066'); }
    }
    // besiegte Roboter: Rauchwolke, dazu fliegen Zahnräder und Schrauben weg
    // Käfig zerbricht: die Gitterstäbe fliegen davon
    if (G.bars && G.bars.length) { G.bars = G.bars.filter(b => (b.t += dt) < 0.9); for (const b of G.bars) { b.vy += 700 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; c.save(); c.globalAlpha = Math.min(1, (0.9 - b.t) * 4); c.translate(b.x, b.y); c.rotate(b.r); Art.rrect(c, -3, -14, 6, 28, 3, '#9aa3ae', '#4a515c', 1.5); c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(-1.5, -11, 1.5, 20); c.restore(); } }
    if (G.poofs && G.poofs.length) {
      G.poofs = G.poofs.filter(q => (q.t += dt) < 0.7);
      for (const q of G.poofs) {
        const k = q.t / 0.7, a = 1 - k;
        for (let i = 0; i < 6; i++) { const an = q.r + i * 1.047, d = 10 + k * 34; c.globalAlpha = a * 0.85; Art.circle(c, q.x + Math.cos(an) * d, q.y - 22 + Math.sin(an) * d * 0.6 - k * 14, 12 + k * 10 - (i % 2) * 3, i % 2 ? '#f2f2f2' : '#d8d8e0'); }
        if (q.m) for (let i = 0; i < 3; i++) { const an = q.r * 2 + i * 2.1, vx = Math.cos(an) * 150, x = q.x + vx * q.t, y = q.y - 30 - 260 * q.t + 520 * q.t * q.t; c.globalAlpha = Math.min(1, a * 2);
          c.save(); c.translate(x, y); c.rotate(q.t * 14 * (i % 2 ? 1 : -1));
          if (i === 1) { Art.rrect(c, -2, -7, 4, 12, 1, '#c8ccd4', '#555', 1); Art.rrect(c, -5, -8, 10, 4, 1, '#c8ccd4', '#555', 1); }
          else { c.fillStyle = '#9aa0aa'; c.strokeStyle = '#444'; c.lineWidth = 1.5; c.beginPath(); for (let j = 0; j < 16; j++) { const rr = j % 2 ? 7 : 9, aa = j / 16 * Math.PI * 2; c.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } c.closePath(); c.fill(); c.stroke(); Art.circle(c, 0, 0, 3, '#444'); }
          c.restore(); }
      }
      c.globalAlpha = 1;
    }
    // Partikel
    for (const q of G.particles) { q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 400 * dt; q.vx *= 0.97; c.globalAlpha = Math.max(0, Math.min(1, q.t * 2)); Art.circle(c, q.x, q.y, q.r, q.col); }
    c.globalAlpha = 1; G.particles = G.particles.filter(q => q.t > 0);
    // eingesammelte Kristalle fliegen zum Zähler oben links
    // eingesammelter Stern fliegt groß und drehend nach oben zur Stern-Anzeige
    G.flyStars = (G.flyStars || []).filter(q => (q.t += dt) < 0.8);
    for (const q of G.flyStars) { const k = q.t / 0.8, e = k * k * (3 - 2 * k), tx = camX + VIEW_W / 2, ty = camY + 28, x = q.x + (tx - q.x) * e, y = q.y + (ty - q.y) * e - Math.sin(k * Math.PI) * 90, r = 22 * (1 + Math.sin(k * Math.PI) * 0.5) * (1 - k * 0.5);
      Art.glowDot(c, x, y, r * 2.2, '255,230,120', 0.6); c.save(); c.translate(x, y); c.rotate(k * 6); Art.star(c, 0, 0, r, r * 0.45, '#ffe066', '#c98a00'); c.restore(); }
    G.flyGems = (G.flyGems || []).filter(q => { q.t += dt; if (q.t >= 0.6) { G.gemPopT = G.time; return false; } return true; });
    for (const q of G.flyGems) { const k = q.t / 0.6, e = k * k, tx = camX + 26, ty = camY + 70, x = q.x + (tx - q.x) * e, y = q.y + (ty - q.y) * e - Math.sin(k * Math.PI) * 60, w = 7 * (1 - k * 0.4);
      c.fillStyle = '#4de3ff'; c.beginPath(); c.moveTo(x, y - w * 1.3); c.lineTo(x + w, y); c.lineTo(x, y + w * 1.3); c.lineTo(x - w, y); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); }
    // eingesammelte Herzen fliegen zur Herz-Anzeige des Helden
    G.flyHearts = (G.flyHearts || []).filter(q => (q.t += dt) < 0.7);
    for (const q of G.flyHearts) { const k = q.t / 0.7, e = k * k, tx = camX + (q.left ? 90 : VIEW_W - 90), ty = camY + 28, x = q.x + (tx - q.x) * e, y = q.y + (ty - q.y) * e - Math.sin(k * Math.PI) * 70; Art.heartShape(c, x, y, 10 * (1 - k * 0.3), '#ff3d6e', '#fff'); }
    // Hieb-Bögen und Treffer-Blitze
    G.slashes = (G.slashes || []).filter(q => (q.t += dt) < 0.26);
    for (const q of G.slashes) { const hero = G.players[q.by] ? G.players[q.by].hero : 'mecha'; Art.slash(c, q, hero); }
    for (const s of G.strikes || []) Art.lightning(c, s, t);
    G.babyHops = (G.babyHops || []).filter(q => (q.t += dt) < 0.7);
    for (const q of G.babyHops) {
      const [x0, y0, x1, y1, tr] = q.a, k = q.t < 0.3 ? q.t / 0.3 : 1 - (q.t - 0.3) / 0.4;
      const x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 50;
      Art.pet(c, x, y, tr ? 'trici' : 'baby', t * 2, false);
      if (q.t > 0.25 && q.t < 0.4) { Art.star(c, x1, y1 - 30, 14, 6, '#ffe066', '#fff'); }
    }
    G.rings = (G.rings || []).filter(q => (q.t += dt) < 0.3);
    for (const q of G.rings) Art.hitRing(c, q);
    for (const tx of G.texts) {
      tx.t -= dt; tx.y -= 40 * dt;
      c.globalAlpha = Math.min(1, tx.t * 2); c.font = 'bold 24px sans-serif'; c.textAlign = 'center';
      c.lineWidth = 5; c.strokeStyle = '#000'; c.strokeText(tx.txt, tx.x, tx.y - 40); c.fillStyle = tx.col; c.fillText(tx.txt, tx.x, tx.y - 40);
    }
    c.globalAlpha = 1; G.texts = G.texts.filter(x => x.t > 0);
    // Dunkle Höhle: Licht nur bei Helden, Fackeln, Lava und Portal
    if (G.dark) {
      const sx = x => x - camX + ox, sy = y => y - camY + oy, L = [];
      const pr = G.easy ? 210 : 175;
      for (const p of G.players) if (p.here) L.push([sx(p.x), sy(p.y - 20), p.down ? 90 : pr]);
      for (const q of G.torches) if (q.lit) L.push([sx(q.x * TILE + 24), sy(q.y * TILE + 10), 260 + Math.sin(t * 9 + q.x) * 6, 1]);
      for (const q of G.lavaTiles) { const X = sx(q.x * TILE + 24), Y = sy(q.y * TILE + 24); if (X > -80 && X < VIEW_W + 80 && Y > -80 && Y < VIEW_H + 80) L.push(G.level.world === 'lava' ? [X, Y, 62, 2] : [X, Y, 62]); }
      if (G.portal && G.portal.open) L.push([sx(G.portal.x * TILE + 24), sy(G.portal.y * TILE + 24), 150]);
      if (G.jelly) for (const j of G.jelly) { if (j.lx == null) continue; const X = sx(j.lx), Y = sy(j.ly); if (X > -60 && X < VIEW_W + 60 && Y > -60 && Y < VIEW_H + 60) L.push([X, Y, 40]); }
      if (G.glowCr) for (const k of G.glowCr) { const X = sx(k.x), Y = sy(k.y - 6); if (X > -60 && X < VIEW_W + 60 && Y > -60 && Y < VIEW_H + 60) L.push([X, Y, 36]); }
      for (const sh of G.shots) L.push([sx(sh.x), sy(sh.y), 50]);
      const lit = G.torches.filter(q => q.lit).length, need = G.torches.length || 1;
      c.save(); c.translate(camX - ox, camY - oy); Art.darkness(c, L, 0.95 - 0.35 * lit / need); c.restore();
      if (G.glowCr) for (const k of G.glowCr) { if (!vis(k.x, k.y)) continue; Art.glowDot(c, k.x, k.y - 8, 30, ['95,240,255', '197,140,255', '125,255,176'][k.h], 0.35 + 0.15 * Math.sin(t * 2 + k.x * 0.1)); }
      // nicht angezündete Fackeln glimmen ein bisschen, damit man sie findet
      for (const q of G.torches) if (!q.lit) { const tw = (Math.sin(t * 3 + q.x) + 1) / 2, fx = q.x * TILE + 24, fy = q.y * TILE + 4; Art.glowDot(c, fx, fy + 6, 46 + tw * 14, '255,154,46', 0.4 + tw * 0.3); c.globalAlpha = 0.6 + tw * 0.4; Art.circle(c, fx, fy, 6 + tw * 3, '#ff9a2e'); Art.circle(c, fx, fy + 1, 3, '#ffe08a'); c.globalAlpha = 1; }
      for (const e of G.enemies) if (vis(e.x, e.y) && e.type !== 'riese') { c.globalAlpha = 0.8; Art.circle(c, e.x - 5, e.y - 26 - (e.z || 0), 2.5, '#f33'); Art.circle(c, e.x + 5, e.y - 26 - (e.z || 0), 2.5, '#f33'); c.globalAlpha = 1; }
    }
    // Denkblasen
    G.bubbles = (G.bubbles || []).filter(b => (b.t -= dt) > 0);
    for (const b of G.bubbles) { const p = G.players[b.p]; if (p && p.here && !p.down) Art.thought(c, p.x, p.y - 70, b.kind, t, Math.min(1, b.t * 3, (b.t0 - b.t) * 6), G.players[1 - b.p]); }
    drawGoalArrow(c);
    c.restore();
    // wütender Boss: der Bildrand pulsiert leicht rot
    if (G.level.boss && !G.bossDead && G.enemies.some(e => e.rage && ENEMY_DEF[e.type] && ENEMY_DEF[e.type].boss && !e.dead)) {
      if (!G.rageG) { const g = c.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.4, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.62); g.addColorStop(0, 'rgba(255,30,30,0)'); g.addColorStop(1, 'rgba(255,30,30,1)'); G.rageG = g; }
      c.globalAlpha = 0.12 + 0.1 * Math.max(0, Math.sin(G.time * 4)); c.fillStyle = G.rageG; c.fillRect(0, 0, VIEW_W, VIEW_H); c.globalAlpha = 1; }
    // Lava-Welt: warmes, leicht pulsierendes Glühen von unten
    if (G.level.world === 'lava' && !G.dark) { if (!G.lavaGlow) { const g = c.createLinearGradient(0, VIEW_H, 0, VIEW_H * 0.35); g.addColorStop(0, 'rgba(255,90,20,1)'); g.addColorStop(1, 'rgba(255,90,20,0)'); G.lavaGlow = g; }
      c.globalAlpha = 0.13 + Math.sin(G.time * 1.6) * 0.04; c.fillStyle = G.lavaGlow; c.fillRect(0, VIEW_H * 0.35, VIEW_W, VIEW_H * 0.65); c.globalAlpha = 1; }
    // Eis-Welt: frostiger, weißlicher Bildrand
    if (G.level.world === 'eis' && !G.dark) { if (!G.frostG) { const g = c.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.45, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.62); g.addColorStop(0, 'rgba(235,248,255,0)'); g.addColorStop(1, 'rgba(235,248,255,0.4)'); G.frostG = g; } c.fillStyle = G.frostG; c.fillRect(0, 0, VIEW_W, VIEW_H); }
    const fancy = !window.LOWFX, rainy = G.level.id === 'wald1b' || G.level.id === 'pirat3'; // bei Ruckeln werden die Licht-Effekte weggelassen
    // Wüste: gleißende Sonne oben rechts mit kleinen Lichtkreisen
    if (fancy && G.level.world === 'wueste' && !G.dark && !G.level.boss) { if (!G.sunG) { const g = c.createRadialGradient(VIEW_W - 40, 20, 0, VIEW_W - 40, 20, 340); g.addColorStop(0, 'rgba(255,245,200,0.55)'); g.addColorStop(0.4, 'rgba(255,220,150,0.18)'); g.addColorStop(1, 'rgba(255,220,150,0)'); G.sunG = g; }
      c.fillStyle = G.sunG; c.fillRect(VIEW_W - 380, 0, 380, 360); const pul = 0.8 + Math.sin(G.time * 0.9) * 0.2;
      for (const [f, r, col] of [[0.35, 18, '255,240,200'], [0.55, 10, '255,200,150'], [0.8, 26, '200,230,255']]) { c.fillStyle = `rgba(${col},${0.16 * pul})`; c.beginPath(); c.arc(VIEW_W - 40 - f * 520, 20 + f * 300, r, 0, Math.PI * 2); c.fill(); } }
    // Regen-Level: Regentropfen und kleine Pfützen-Ringe (nur Bild)
    if (rainy && fancy) {
      c.fillStyle = 'rgba(30,40,70,0.12)'; c.fillRect(0, 0, VIEW_W, VIEW_H);
      c.strokeStyle = 'rgba(210,225,255,0.55)'; c.lineWidth = 1.5; c.beginPath();
      for (let i = 0; i < 90; i++) { const sp = 0.9 + (i % 7) * 0.08, ph = (G.time * sp + i * 0.137) % 1, x = ((i * 97.3 + ph * 120 - camX * 0.6) % (VIEW_W + 120) + VIEW_W + 120) % (VIEW_W + 120) - 60, y = ph * (VIEW_H + 40) - 20; c.moveTo(x, y); c.lineTo(x - 5, y + 16); }
      c.stroke();
      c.strokeStyle = 'rgba(220,235,255,0.5)'; c.lineWidth = 1.2;
      for (let i = 0; i < 14; i++) { const ph = (G.time * 1.4 + i * 0.29) % 1, x = (i * 173 + Math.floor(G.time * 1.4 + i * 0.29) * 61) % VIEW_W, y = 60 + (i * 89 + Math.floor(G.time * 1.4 + i * 0.29) * 37) % (VIEW_H - 80); c.globalAlpha = 1 - ph; c.beginPath(); c.ellipse(x, y, 3 + ph * 12, (3 + ph * 12) * 0.4, 0, 0, Math.PI * 2); c.stroke(); }
      c.globalAlpha = 1;
    }
    // Korallen-Riff: kleine Fischschwärme ziehen vorbei
    if (G.level.world === 'meer' && !G.dark && !G.level.boss) for (let sw = 0; sw < 2; sw++) {
      const dir = sw ? -1 : 1, span = VIEW_W + 300, bx = ((G.time * (40 + sw * 15) * dir + sw * 500 - camX * 0.3) % span + span) % span - 150, by = 120 + sw * 230 + Math.sin(G.time * 0.8 + sw) * 30, col = sw ? '#ffb02e' : '#ff7a9a';
      for (let f = 0; f < 6; f++) { const fx = bx - dir * (f % 3) * 22 + Math.sin(G.time * 3 + f) * 4, fy = by + (f - 2.5) * 12 + Math.cos(G.time * 2 + f) * 4, w = Math.sin(G.time * 12 + f) * 3;
        c.fillStyle = col; c.beginPath(); c.ellipse(fx, fy, 8, 4.5, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.moveTo(fx - dir * 6, fy); c.lineTo(fx - dir * 13, fy - 5 + w); c.lineTo(fx - dir * 13, fy + 5 + w); c.closePath(); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(fx + dir * 4, fy - 1, 1.8, 0, Math.PI * 2); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(fx + dir * 4.4, fy - 1, 0.9, 0, Math.PI * 2); c.fill(); } }
    // Korallen-Riff: ab und zu schwimmt gemütlich eine Meeresschildkröte durchs Bild
    if (G.level.world === 'meer' && !G.dark && !G.level.boss) { const per = 26, k = (G.time % per) / 16, n = Math.floor(G.time / per), dir = n % 2 ? -1 : 1;
      if (k < 1) { const x = dir > 0 ? -60 + k * (VIEW_W + 120) : VIEW_W + 60 - k * (VIEW_W + 120), y = 70 + ((n * 131) % 110) + Math.sin(k * 9) * 10, fl = Math.sin(G.time * 3);
        c.save(); c.translate(x, y); c.scale(dir * 1.2, 1.2); c.fillStyle = 'rgba(0,40,60,0.12)'; c.beginPath(); c.ellipse(-6, 34, 26, 7, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 0.85;
        c.fillStyle = '#7ac46a'; for (const [fx, fy, a] of [[10, -14, -0.6 - fl * 0.5], [10, 14, 0.6 + fl * 0.5], [-16, -10, -2.4 + fl * 0.3], [-16, 10, 2.4 - fl * 0.3]]) { c.save(); c.translate(fx, fy); c.rotate(a); c.beginPath(); c.ellipse(fx > 0 ? 10 : 6, 0, fx > 0 ? 12 : 7, 4.5, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
        c.beginPath(); c.ellipse(26, 0, 9, 7.5, 0, 0, Math.PI * 2); c.fill(); Art.circle(c, 30, -3, 2, '#fff'); Art.circle(c, 30.6, -3, 1.1, '#111');
        c.fillStyle = '#8a6a3a'; c.beginPath(); c.ellipse(0, 0, 20, 16, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#5a4020'; c.lineWidth = 1.5; c.stroke();
        c.fillStyle = '#a8854a'; for (const [hx, hy] of [[0, 0], [-10, -7], [-10, 7], [10, -7], [10, 7]]) { c.beginPath(); for (let j = 0; j < 6; j++) { const a = j * Math.PI / 3; c.lineTo(hx + Math.cos(a) * 5.5, hy + Math.sin(a) * 4.5); } c.closePath(); c.fill(); }
        c.restore(); } }
    // Dschungel: bunte Schmetterlinge flattern herum
    if ((G.level.world === 'wald' || G.level.world === 'bonus') && !G.dark && !G.level.boss && G.level.id !== 'wald1b') for (let i = 0; i < 3; i++) {
      const T = G.time * 0.35 + i * 2.1, x = ((Math.sin(T * 0.7 + i) * 0.45 + 0.5) * VIEW_W + i * 300 - camX * 0.15) % (VIEW_W + 60), y = (Math.sin(T * 1.3 + i * 3) * 0.35 + 0.5) * VIEW_H, fl = Math.abs(Math.sin(G.time * 14 + i)), col = ['#ff7ac8', '#ffd23f', '#7ad3ff'][i];
      c.save(); c.translate(x < 0 ? x + VIEW_W + 60 : x, y); c.scale(1.5, 1.5); c.fillStyle = col; c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1;
      for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(sd * 5 * fl, -3, 6 * fl + 1, 5, sd * 0.4, 0, Math.PI * 2); c.fill(); c.stroke(); c.beginPath(); c.ellipse(sd * 4 * fl, 4, 4 * fl + 1, 3.5, -sd * 0.4, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = '#333'; c.fillRect(-1, -6, 2, 12); c.restore(); }
    // Wolken-Insel: ein kleiner Vogelschwarm zieht in Keilform vorbei
    if (G.level.world === 'wolken' && !G.level.boss) { const n = Math.floor(G.time / 14), k = (G.time % 14) / 7; if (k < 1) { const bx = VIEW_W + 60 - k * (VIEW_W + 260), by = 90 + ((n * 173) % 260);
      c.strokeStyle = 'rgba(60,70,110,0.75)'; c.lineWidth = 2.2; c.lineCap = 'round';
      for (let i = 0; i < 5; i++) { const off = Math.ceil(i / 2) * (i % 2 ? 1 : -1), x = bx + Math.abs(off) * 22, y = by + off * 16 + Math.sin(G.time * 3 + i) * 3, w = Math.sin(G.time * 9 + i * 1.7) * 5;
        c.beginPath(); c.moveTo(x - 9, y - w); c.quadraticCurveTo(x - 4, y - 5, x, y); c.quadraticCurveTo(x + 4, y - 5, x + 9, y - w); c.stroke(); } c.lineCap = 'butt'; } }
    // Wüste: ab und zu rollt ein Steppenläufer durchs Bild
    if (G.level.world === 'wueste' && !G.dark && !G.level.boss) { const n = Math.floor(G.time / 11), k = (G.time % 11) / 4.5; if (k < 1) { const x = -40 + k * (VIEW_W + 80), y = 300 + ((n * 137) % 180) - Math.abs(Math.sin(k * 18)) * 22, r = 15;
      c.save(); c.translate(x, y); c.rotate(k * 30); c.strokeStyle = '#9a7040'; c.lineWidth = 2; for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(Math.cos(i * 2.4) * 4, Math.sin(i * 2.4) * 4, r - (i % 3) * 3, i, i + 4.2); c.stroke(); } c.strokeStyle = '#c49a5e'; c.lineWidth = 1.2; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(0, 0, r - 2 - i * 2, i * 1.3, i * 1.3 + 3.5); c.stroke(); } c.restore();
      c.fillStyle = 'rgba(0,0,0,0.15)'; c.beginPath(); c.ellipse(x, 300 + ((n * 137) % 180) + r + 4, r, 4, 0, 0, Math.PI * 2); c.fill(); } }
    // Weltall: ab und zu saust eine Sternschnuppe vorbei
    if (G.level.world === 'weltall') { const n = Math.floor(G.time / 4.5), k = (G.time % 4.5) / 0.9; if (k < 1) { const sx = ((n * 397) % 700) + 150, sy = ((n * 211) % 180) + 30, x = sx + k * 260, y = sy + k * 110, a = Math.sin(k * Math.PI);
      const g = c.createLinearGradient(x - 90, y - 38, x, y); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(255,255,230,${a})`); c.strokeStyle = g; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 90, y - 38); c.lineTo(x, y); c.stroke(); c.lineCap = 'butt'; c.globalAlpha = a; Art.star(c, x, y, 6, 2.5, '#fff'); c.globalAlpha = 1; } }
    if (fancy && G.level.world === 'meer' && !G.dark) Art.caustics(c, G.time, camX, camY);
    // Roboter-Boss-Arenen: zwei Suchscheinwerfer schwenken über den Boden
    if (fancy && G.level.boss && (G.level.world === 'burg' || (G.level.theme || 'boss') === 'boss' || G.level.world === 'weltall')) { c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 2; i++) { const a = Math.sin(G.time * 0.5 + i * 2.3) * 0.55, ox = i ? VIEW_W * 0.8 : VIEW_W * 0.2, L = VIEW_H * 1.25, w = 0.16;
        const gx = ox + Math.sin(a) * L, gy = Math.cos(a) * L, g = c.createRadialGradient(ox, -20, 10, ox, -20, L); g.addColorStop(0, 'rgba(255,250,210,0.16)'); g.addColorStop(1, 'rgba(255,250,210,0)');
        c.fillStyle = g; c.beginPath(); c.moveTo(ox, -20); c.lineTo(ox + Math.sin(a - w) * L, -20 + Math.cos(a - w) * L); c.lineTo(ox + Math.sin(a + w) * L, -20 + Math.cos(a + w) * L); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,250,210,0.07)'; c.beginPath(); c.ellipse(gx * 0.72 + ox * 0.28, -20 + gy * 0.72, 70, 30, 0, 0, Math.PI * 2); c.fill(); }
      c.restore(); }
    if (fancy && !rainy && !G.dark && !G.level.boss) Art.sunRays(c, G.level.theme || G.level.world, G.time, camX);
    if (fancy && !rainy && !G.dark && !G.level.boss) Art.cloudShadows(c, G.level.theme || G.level.world, G.time, camX, camY);
    if (!G.dark) Art.ambience(c, ((G.level.theme || (G.level.boss ? 'boss' : G.level.world)) === 'boss') ? 'burg' : G.level.world, dt, G.time, camX, camY);
    Art.vignette(c);
    if (hud) drawHud(c, dt, ox - camX, oy - camY);
  }

  // Pfeil zum nächsten Ziel (Stern, sonst offenes Portal)
  function drawGoalArrow(c) {
    const me = G.role === 'local' ? null : G.players[G.myIdx];
    const from = me || { x: camX + VIEW_W / 2, y: camY + VIEW_H / 2 };
    let target = null, bd = 1e9;
    const consider = (x, y, type) => { const d = U.dist(from.x, from.y, x, y); if (d < bd) { bd = d; target = { x, y, type }; } };
    if (!G.goalDone) {
      if (G.goal === 'stars' || G.goal === 'thieves') { for (const it of G.items) if (it.type === 'star') consider(it.x, it.y, 'stars'); if (!target && G.goal === 'thieves') for (const e of G.enemies) if (e.type === 'dieb') consider(e.x, e.y, 'thieves'); }
      else if (G.goal === 'eggs' || G.goal === 'parts' || G.goal === 'treasure' || G.goal === 'fossil') { if (me && me.carry && G.nest) consider(G.nest.x * TILE + 24, G.nest.y * TILE + 40, 'nest'); else { for (const k of G.digs || new Map()) consider((k[0] % 1000) * TILE + 24, Math.floor(k[0] / 1000) * TILE + 30, 'fossil'); for (const it of G.items) if (it.type === 'bone' || it.type === 'chest' || it.type === 'egg' || it.type === 'part') consider(it.x, it.y, G.goal); } }
      else if (G.goal === 'rescue') { for (const cg of G.cages.values()) consider(cg.x * TILE + 24, cg.y * TILE + 40, 'rescue'); }
      else if (G.goal === 'herd') { if (me && G.herd.some(h => h.owner === me.idx) && G.nest) consider(G.nest.x * TILE + 24, G.nest.y * TILE + 40, 'nest'); else for (const it of G.items) if (it.type === 'lost') consider(it.x, it.y, 'herd'); }
      else if (G.goal === 'targets') { for (const q of G.torches) if (!q.lit) consider(q.x * TILE + 24, q.y * TILE + 40, 'targets'); }
      else if (G.goal === 'paint') { for (const [k, v] of G.paint) if (!v) consider((k % 1000) * TILE + 24, Math.floor(k / 1000) * TILE + 40, 'paint'); }
      else if (G.goal === 'lights') { for (const q of G.torches) if (!q.lit) consider(q.x * TILE + 24, q.y * TILE + 40, 'lights'); }
      else if (G.goal === 'ball' && G.ball && G.ball.gone <= 0) consider(G.ball.x, G.ball.y + 14, 'ball');
    }
    if (!target && G.portal && G.portal.open) target = { x: G.portal.x * TILE + 24, y: G.portal.y * TILE + 40 };
    if (!target) return;
    const sx = target.x - camX, sy = target.y - 30 - camY;
    if (sx > viewL + 30 && sx < viewR - 30 && sy > 30 && sy < VIEW_H - 30) return;
    const cx = camX + VIEW_W / 2, cy = camY + VIEW_H / 2, a = Math.atan2(target.y - 30 - cy, target.x - cx);
    const ex = camX + U.clamp(VIEW_W / 2 + Math.cos(a) * 1000, viewL + 50, viewR - 50), ey = camY + U.clamp(VIEW_H / 2 + Math.sin(a) * 1000, 90, VIEW_H - 70);
    const pulse = 1 + Math.sin(G.time * 6) * 0.12;
    c.save(); c.translate(ex, ey); c.scale(pulse, pulse);
    Art.circle(c, 0, 0, 22, 'rgba(0,0,0,0.45)', '#ffe066', 3);
    if (target.type === 'nest') { if (G.goal === 'fossil') Art.goalIcon(c, 'fossil', 0, 0, 0.8, true, G.time); else if (G.goal === 'treasure') Art.goalIcon(c, 'treasure', 0, 0, 0.8, true, G.time); else if (G.goal === 'parts') Art.goalIcon(c, 'escape', 0, 0, 0.8, true, G.time); else { Art.circle(c, 0, 4, 12, '#8b5a2b'); Art.egg(c, 0, -2, 0.8, G.time); } }
    else if (target.type) Art.goalIcon(c, target.type, 0, 0, 0.8, true, G.time); else Art.circle(c, 0, 0, 11, `hsl(${(G.time * 120) % 360},90%,60%)`);
    c.rotate(a); c.fillStyle = '#ffe066'; c.beginPath(); c.moveTo(38, 0); c.lineTo(26, -10); c.lineTo(26, 10); c.closePath(); c.fill();
    c.restore();
  }
  // Anzeigen (Herzen, Zähler, Super-Kraft-Knöpfe) werden durchsichtig, wo darunter ein Held,
  // ein Gegner oder etwas Wichtiges liegt (Fackel, Schalter, Schatz, Ei, Baby ...): nichts verschwindet unter der Anzeige
  let hudCv = null;
  function hudSpots() {
    const pts = [], T = v => v * TILE + 24;
    for (const p of G.players) if (p.here) pts.push([p.x, p.y - 30]);
    for (const e of G.enemies) if (!e.dead) pts.push([e.x, e.y - 24 - (e.z || 0)]);
    for (const it of G.items) pts.push([it.x, it.y - 16]);
    for (const q of [...G.torches, ...G.plates, ...G.switches, ...G.levers, ...G.holds, ...G.teles, ...G.simonTiles, ...G.flags]) pts.push([T(q.x), T(q.y)]);
    for (const m of [G.cages, G.cracks, G.digs, G.iceblocks, G.rocks]) if (m) for (const k of m.keys()) pts.push([T(k % 1000), T(Math.floor(k / 1000))]);
    if (G.simon) pts.push([T(G.simon.x), T(G.simon.y)]);
    if (G.nest) pts.push([T(G.nest.x) + 24, T(G.nest.y) + 24]);
    if (G.portal) pts.push([T(G.portal.x), T(G.portal.y)]);
    if (G.ball) pts.push([G.ball.x, G.ball.y]);
    return pts;
  }
  function hudZone(x, y) {
    const midX = VIEW_W / 2, near = (cx, cy, r) => (x - cx) * (x - cx) + (y - cy) * (y - cy) < r * r;
    if (x < 195 && y < 140) return true;
    if (Math.abs(x - midX) < 175 && y < 60) return true;
    if (G.enemies.some(e => !e.dead && ENEMY_DEF[e.type] && ENEMY_DEF[e.type].boss) && Math.abs(x - midX) < 215 && y < 90) return true;
    if (G.role === 'local') return (x > VIEW_W - 195 && y < 60) || near(58, VIEW_H - 84, 80) || near(VIEW_W - 124, VIEW_H - 84, 80);
    return (x > VIEW_W - 145 && y < 60) || (!Input.isTouchDev && near(midX, VIEW_H - 80, 80));
  }
  function drawHud(c, dt, ox, oy, views) {
    views = views || [[ox, oy, 0, VIEW_W]];
    const holes = [];
    if (!G.dorf) for (const [x, y] of hudSpots()) for (const [vx, vy, l, r] of views) { const sx = x + vx, sy = y + vy; if (sx >= l && sx < r && sy > -30 && sy < VIEW_H + 30 && hudZone(sx, sy)) holes.push([sx, sy]); }
    if (!holes.length) { drawHudRaw(c, dt, ox, oy); return; }
    const m = c.getTransform(), k = Math.max(0.25, Math.min(4, Math.hypot(m.a, m.b) || 1)), w = Math.ceil(VIEW_W * k), h = Math.ceil(VIEW_H * k);
    if (!hudCv) hudCv = document.createElement('canvas');
    if (hudCv.width !== w || hudCv.height !== h) { hudCv.width = w; hudCv.height = h; }
    const q = hudCv.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, w, h); q.setTransform(k, 0, 0, k, 0, 0);
    drawHudRaw(q, dt, ox, oy);
    q.globalCompositeOperation = 'destination-out';
    for (const [x, y] of holes) { const g = q.createRadialGradient(x, y, 24, x, y, 60); g.addColorStop(0, 'rgba(0,0,0,0.88)'); g.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = g; q.fillRect(x - 60, y - 60, 120, 120); }
    q.globalCompositeOperation = 'source-over'; q.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(hudCv, 0, 0, VIEW_W, VIEW_H);
  }
  function drawHudRaw(c, dt, ox, oy) {
    // Kreis-Blende beim Levelstart: öffnet sich um den eigenen Helden
    if (G.iris != null && G.iris < 0.8) { G.iris += Math.min(dt, 0.05); const me0 = G.players[G.myIdx || 0] || G.players[0], k = G.iris / 0.8, R = 20 + k * k * 1100, px = me0.x - camX + (ox || 0), py = me0.y - 30 - camY + (oy || 0);
      c.save(); c.fillStyle = '#0a0a18'; c.beginPath(); c.rect(0, 0, VIEW_W, VIEW_H); c.arc(px, py, R, 0, Math.PI * 2, true); c.fill('evenodd'); c.restore(); }
    const t = G.time;
    const me = G.players[G.myIdx] || G.players[0];
    // wenig Leben: die letzten Herzen pochen; gerade getroffen: roter Rand
    const drawHearts = (p, x, y, s) => { const low = p.hp <= 2 && !p.down, pulse = low ? 1 + Math.abs(Math.sin(G.time * 6)) * 0.25 : 1; for (let i = 0; i < MAX_HP; i++) Art.heartShape(c, x + i * s * 2.4, y, s * (i < p.hp ? pulse : 1), i < p.hp ? '#ff3d6e' : 'rgba(0,0,0,0.35)', '#fff');
      // verlorenes Herz zerbricht in zwei Hälften, die herunterfallen
      const ph = (G.hudHp || (G.hudHp = {})), pk = p.idx; if (ph[pk] != null && p.hp < ph[pk] && p.hp >= 0) for (let i = p.hp; i < Math.min(MAX_HP, ph[pk]); i++) (G.brokeH = G.brokeH || []).push({ x: x + i * s * 2.4, y, s, t: 0 }); ph[pk] = p.hp;
      if (G.brokeH && G.brokeH.length) { G.brokeH = G.brokeH.filter(q => q.t < 0.8); for (const q of G.brokeH) { if (Math.abs(q.x - x) > MAX_HP * s * 2.4 + 2 || q.y !== y) continue; q.t += dt; const k = q.t / 0.8; c.globalAlpha = 1 - k;
        for (const sd of [-1, 1]) { c.save(); c.translate(q.x + sd * (3 + k * 18), q.y + k * k * 60); c.rotate(sd * k * 1.4); c.beginPath(); c.rect(sd < 0 ? -q.s * 2 : 0, -q.s * 2, q.s * 2, q.s * 4); c.clip(); Art.heartShape(c, 0, 0, q.s, '#ff3d6e', '#fff'); c.restore(); } c.globalAlpha = 1; } } };
    // Team-Blitz: Bildschirm blitzt gelb auf, Blitze zucken vom Himmel
    if (G.teamFlash && G.teamFlash.t > 0) { const f = G.teamFlash; f.t -= dt; const k = Math.max(0, f.t / 0.75); let sd = f.seed + Math.floor(f.t * 14); const rr = () => (sd = (sd * 16807 + 7) % 2147483647) / 2147483647;
      c.fillStyle = `rgba(255,250,200,${k * k * 0.55})`; c.fillRect(0, 0, VIEW_W, VIEW_H); c.lineJoin = 'round'; c.lineCap = 'round';
      for (let b = 0; b < 5; b++) { let x = 80 + rr() * (VIEW_W - 160), y = -10; const pts = [[x, y]]; while (y < VIEW_H * (0.45 + rr() * 0.45)) { y += 30 + rr() * 30; x += (rr() - 0.5) * 70; pts.push([x, y]); }
        for (const [w, col] of [[10, `rgba(255,220,60,${k * 0.5})`], [4, `rgba(255,255,255,${k})`]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(([a, b2], i) => i ? c.lineTo(a, b2) : c.moveTo(a, b2)); c.stroke(); } }
      c.lineJoin = 'miter'; c.lineCap = 'butt'; }
    if (G.bossFlash > 0) { G.bossFlash -= dt; c.fillStyle = `rgba(255,255,240,${Math.max(0, G.bossFlash / 0.6) * 0.85})`; c.fillRect(0, 0, VIEW_W, VIEW_H); }
    { const me1 = G.players[G.myIdx || 0]; if (me1 && me1.hp0 != null && me1.hp < me1.hp0) G.hurtFlash = 0.35; if (me1) me1.hp0 = me1.hp; if (G.hurtFlash > 0) { G.hurtFlash -= dt; const g = c.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.35, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.6); g.addColorStop(0, 'rgba(255,0,0,0)'); g.addColorStop(1, `rgba(255,30,30,${G.hurtFlash * 1.4})`); c.fillStyle = g; c.fillRect(0, 0, VIEW_W, VIEW_H); } }
    const panel = (x, y, w, h, pi) => { Art.rrect(c, x, y, w, h, 12, 'rgba(0,0,0,0.45)'); if (pi != null) { c.fillStyle = pi === 1 ? '#ffb02e' : '#4de3ff'; c.fillRect(x + 12, y + h - 4, w - 24, 3); } };
    if (G.role === 'local') {
      panel(8, 8, 170, 40, 0); drawHearts(G.players[0], 30, 28, 11);
      panel(VIEW_W - 178, 8, 170, 40, 1); drawHearts(G.players[1], VIEW_W - 156, 28, 11);
    } else {
      panel(8, 8, 170, 40, me.idx); drawHearts(me, 30, 28, 11);
      const o = G.players[1 - G.myIdx];
      if (o.here) { panel(VIEW_W - 136, 8, 128, 30, o.idx); drawHearts(o, VIEW_W - 120, 23, 7); c.fillStyle = HEROES[o.hero].color; Art.circle(c, VIEW_W - 22, 23, 7, HEROES[o.hero].color, '#fff'); }
      else { c.fillStyle = '#fff'; c.font = 'bold 16px sans-serif'; c.textAlign = 'right'; c.fillText('Freund fehlt...', VIEW_W - 14, 28); }
    }
    // Sterne + Kristalle
    const midX = VIEW_W / 2;
    const need = goalNeed(), have = Math.min(goalHave(), need);
    if (need && need <= 8) {
      const w = need * 38 + 24; panel(midX - w / 2, 8, w, 40);
      // gerade geschafftes Ziel-Symbol hüpft groß auf und funkelt
      if (G.goalShown == null || have < G.goalShown) G.goalShown = have; if (have > G.goalShown) { G.goalShown = have; G.goalPopT = G.time; }
      const pk = G.time - (G.goalPopT || -9);
      for (let i = 0; i < need; i++) { const x = midX - (need - 1) * 19 + i * 38, pop = i === have - 1 && pk < 0.6 ? Math.sin(pk / 0.6 * Math.PI) : 0;
        if (pop) { c.save(); c.translate(x, 28); c.scale(1 + pop * 0.7, 1 + pop * 0.7); Art.goalIcon(c, G.goal, 0, 0, 1, true, t); c.restore(); for (let j = 0; j < 6; j++) { const a = j * 1.047 + pk * 3; Art.star(c, x + Math.cos(a) * 30 * pop, 28 + Math.sin(a) * 30 * pop, 4, 1.6, '#ffe066'); } }
        else Art.goalIcon(c, G.goal, x, 28, 1, i < have, t); }
    } else if (need) {
      panel(midX - 80, 8, 160, 40); Art.goalIcon(c, G.goal, midX - 48, 28, 1, true, t);
      c.fillStyle = '#fff'; c.font = 'bold 22px sans-serif'; c.textAlign = 'left'; c.fillText(have + ' / ' + need, midX - 26, 36);
    } else if (G.goal === 'escape') { panel(midX - 30, 8, 60, 40); Art.goalIcon(c, 'escape', midX, 28, 1, true, t); }
    else if (G.goal === 'race' && G.portal && G.racerHome) {
      // Renn-Anzeige: wie weit ist der Robo schon?
      const r = G.enemies.find(e => e.type === 'renner'), px = G.portal.x * TILE + 24, py = G.portal.y * TILE + 34;
      const full = U.dist(G.racerHome.x, G.racerHome.y, px, py) || 1, qr = r ? U.clamp(1 - U.dist(r.x, r.y, px, py) / full, 0, 1) : 0, qm = U.clamp(1 - U.dist(me.x, me.y, px, py) / full, 0, 1);
      panel(midX - 130, 8, 260, 40); Art.goalIcon(c, 'race', midX + 112, 26, 0.8, true, t);
      Art.rrect(c, midX - 116, 24, 210, 8, 4, 'rgba(255,255,255,0.3)');
      Art.circle(c, midX - 116 + qr * 210, 28, 8, '#e33', '#fff', 2);
      Art.circle(c, midX - 116 + qm * 210, 28, 8, HEROES[me.hero].color, '#fff', 2);
    }
    // Auftrags-Karte am Anfang (nur Bilder)
    if (G.cardT > 0) { G.cardT -= dt; Art.mission(c, G.goal, midX - 40, 300, Math.min(1, G.cardT * 1.5, (4.8 - G.cardT) * 3), t, { need, hero: me.hero }); }
    // versteckte Baby-Dinos auf dieser Karte
    if (G.kids && G.kids[1]) { const all = G.kids[0] >= G.kids[1]; panel(8, 92, 118, 36); if (G.kidShown !== G.kids[0]) { if (G.kidShown != null && G.kids[0] > G.kidShown) G.kidPopT = G.time; G.kidShown = G.kids[0]; } const kp = G.kidPopT != null ? Math.max(0, 1 - (G.time - G.kidPopT) / 0.5) : 0; Art.pet(c, 30, 124 - Math.sin(kp * Math.PI) * 10, 'baby', t, kp > 0, false, 1 + kp * 0.3); c.fillStyle = all ? '#ffe066' : '#fff'; c.font = 'bold 20px sans-serif'; c.textAlign = 'left'; c.fillText(G.kids[0] + '/' + G.kids[1], 50, 118); if (G.babies) { panel(130, 92, 76, 36); Art.heartShape(c, 148, 110, 8, '#ff3d6e', '#fff'); c.fillStyle = '#fff'; c.fillText(G.babies, 162, 118); } }
    panel(8, 54, 100, 32);
    { const gp = G.gemPopT != null ? Math.max(0, 1 - (G.time - G.gemPopT) / 0.25) : 0, sc = 1 + gp * 0.35; c.save(); c.translate(26, 70); c.scale(sc, sc);
      c.fillStyle = '#4de3ff'; c.beginPath(); c.moveTo(0, -10); c.lineTo(10, 0); c.lineTo(0, 10); c.lineTo(-10, 0); c.fill(); c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.moveTo(0, -10); c.lineTo(4, -4); c.lineTo(0, 0); c.lineTo(-4, -4); c.fill(); c.restore();
      c.fillStyle = gp > 0 ? '#bff6ff' : '#fff'; c.font = `bold ${Math.round(22 * (1 + gp * 0.2))}px sans-serif`; c.textAlign = 'left'; c.fillText(G.gems, 44, 78); }
    // Super-Kraft-Knöpfe: jeder Held hat seine eigene Leiste
    const ultBtn = (x, y, p, key, pad) => {
      const full = p.ult >= 1 && !(p.ultT > 0), act = p.ultT > 0, pul = full ? Math.sin(t * 7) * 0.5 + 0.5 : 0, R = full ? 38 + pul * 5 : 30, col = HEROES[p.hero].color;
      c.save();
      if (full) { c.save(); c.translate(x, y); c.rotate(t * 1.6); for (let k = 0; k < 12; k++) { c.rotate(Math.PI / 6); c.fillStyle = `hsla(${(k * 30 + t * 220) % 360},95%,62%,0.8)`; c.beginPath(); c.moveTo(-6, R - 4); c.lineTo(0, R + 20 + pul * 10); c.lineTo(6, R - 4); c.fill(); } c.restore();
        const g = c.createRadialGradient(x, y, R * 0.6, x, y, R * 1.9); g.addColorStop(0, 'rgba(255,240,120,0.8)'); g.addColorStop(1, 'rgba(255,240,120,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, R * 1.9, 0, Math.PI * 2); c.fill(); }
      Art.circle(c, x, y, R + 4, 'rgba(0,0,0,0.55)');
      const fr = act ? p.ultT / (p.ultLen || 3) : Math.min(1, p.ult || 0);
      if (fr > 0) { c.fillStyle = full ? `hsl(${(t * 200) % 360},90%,60%)` : col; c.beginPath(); c.moveTo(x, y); c.arc(x, y, R, -Math.PI / 2, -Math.PI / 2 + fr * Math.PI * 2); c.closePath(); c.fill(); }
      c.strokeStyle = full ? '#fff' : 'rgba(255,255,255,0.7)'; c.lineWidth = full ? 4 : 2.5; c.beginPath(); c.arc(x, y, R, 0, Math.PI * 2); c.stroke();
      c.globalAlpha = full || act ? 1 : 0.55; c.font = `${Math.round(R * 0.95)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText({ rex: '🦖', dino: '🔥', robo: '⚡', mecha: '⚔️' }[p.hero] || '⭐', x, y + 2); c.textBaseline = 'alphabetic'; c.globalAlpha = 1;
      if (full && key) { const ky = y + R + 16; Art.rrect(c, x - (pad ? 30 : 13), ky - 13, 26, 26, 6, '#eee', '#333', 2); c.fillStyle = '#222'; c.font = 'bold 17px sans-serif'; c.fillText(key, x - (pad ? 17 : 0), ky + 6); if (pad) Art.padB(c, x + 17, ky, 12); }
      c.restore();
    };
    if (G.role === 'local') { ultBtn(58, VIEW_H - 84, G.players[0], 'E', false); ultBtn(VIEW_W - 124, VIEW_H - 84, G.players[1], '⇧', false); }
    else {
      if (!Input.isTouchDev) ultBtn(midX, VIEW_H - 80, me, 'E', true);
      const o = G.players[1 - G.myIdx]; if (o && o.here) { const ox = VIEW_W - 132, ow = 120; Art.rrect(c, ox - 2, 41, ow + 4, 10, 5, 'rgba(0,0,0,0.5)'); const of = o.ultT > 0 ? o.ultT / (o.ultLen || 3) : Math.min(1, o.ult || 0); if (of > 0) Art.rrect(c, ox, 43, Math.max(6, ow * of), 6, 3, o.ult >= 1 || o.ultT > 0 ? `hsl(${(t * 200) % 360},90%,60%)` : HEROES[o.hero].color); }
    }
    if (Input.isTouchDev && me) { const b = document.getElementById('b-team'); if (b) { const full = me.ult >= 1 && !(me.ultT > 0), fr = me.ultT > 0 ? me.ultT / (me.ultLen || 3) : Math.min(1, me.ult || 0), ic = { rex: '🦖', dino: '🔥', robo: '⚡', mecha: '⚔️' }[me.hero] || '⚡';
        if (b.textContent !== ic) b.textContent = ic; b.classList.toggle('full', full); b.style.setProperty('--p', Math.round(fr * 100) + '%'); } }
    // Boss-Leben
    const boss = G.enemies.find(e => ENEMY_DEF[e.type].boss);
    if (boss) {
      const w = 400; Art.rrect(c, midX - w / 2 - 4, 56, w + 8, 24, 10, 'rgba(0,0,0,0.6)');
      // weißer Rest-Balken läuft langsam hinterher, damit man jeden Treffer sieht
      const fr = Math.max(0, boss.hp / boss.maxHp); if (G.bossChip == null || G.bossChipId !== boss.id || G.bossChip < fr) { G.bossChip = fr; G.bossChipId = boss.id; } else G.bossChip = Math.max(fr, G.bossChip - dt * 0.25);
      if (G.bossChip > fr + 0.002) Art.rrect(c, midX - w / 2, 60, w * G.bossChip, 16, 8, '#ffd36e');
      Art.rrect(c, midX - w / 2, 60, w * fr, 16, 8, boss.rage ? '#ff3d6e' : '#9b5de5');
      if (fr > 0.02) { c.fillStyle = 'rgba(255,255,255,0.28)'; c.fillRect(midX - w / 2 + 6, 62, w * fr - 12, 4); }
      c.fillStyle = '#fff'; c.font = 'bold 14px sans-serif'; { const bl = [{ lavarex: '🦖 Robo-Rex', frostbot: '🐘 Mammut-Bot', megabot: '👑 Robo-König', kaiser: '🤖 Robo-Kaiser', ufoboss: '🛸 Ufo-Kapitän', krake: '🐙 Robo-Krake', blitzwolke: '⛈ Blitz-Wolke', steingolem: '🗿 Stein-Golem', kapitaen: '🏴‍☠️ Robo-Kapitän', sandwurm: '🐛 Robo-Sandwurm' }[boss.type], midX, 73]; c.lineWidth = 3; c.strokeStyle = 'rgba(40,20,60,0.75)'; c.strokeText(...bl); c.fillText(...bl); };
    }
    // schlafendes Baby in der Nähe: Angriffs-Knopf zeigen (aufwecken!)
    for (const it of G.items) if (it.type === 'kidz' && U.dist(me.x, me.y, it.x, it.y) < 150) { const bob = Math.abs(Math.sin(t * 5)) * 5; Art.rrect(c, it.x + ox - 46, it.y + oy - 86 - bob, 92, 34, 12, 'rgba(0,0,0,0.55)'); c.font = 'bold 18px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(G.role === 'local' ? '⚔' : 'Leer', it.x + ox - 16, it.y + oy - 63 - bob); Art.padB(c, it.x + ox + 26, it.y + oy - 69 - bob, 11); }
    // Hinweis auf noch versteckte Babys: nach dem Auftrag (oder nach 2 Minuten) zeigen kleine Herzen am Rand, wo sie sind
    if (G.kids && G.kids[0] < G.kids[1] && (G.goalDone || G.time - (G.lvT0 || 0) > 120)) {
      const spots = G.items.filter(it => it.type === 'kid' || it.type === 'kidz').map(it => [it.x, it.y]);
      for (const k of G.kidBush || []) spots.push([(k % 1000) * TILE + 24, Math.floor(k / 1000) * TILE + 40]);
      for (const [x, y] of spots) {
        const sx = x + ox, sy = y - 20 + oy;
        if (sx > 0 && sx < VIEW_W && sy > 0 && sy < VIEW_H) { Art.heartShape(c, sx, sy - 44 - Math.abs(Math.sin(t * 4)) * 8, 9, '#ff6fa8', '#fff'); continue; }
        const cx = VIEW_W / 2, cy = VIEW_H / 2, a = Math.atan2(sy - cy, sx - cx);
        const ex = U.clamp(cx + Math.cos(a) * 1000, 30, VIEW_W - 30), ey = U.clamp(cy + Math.sin(a) * 1000, 140, VIEW_H - 50);
        const pul = 1 + Math.sin(t * 5) * 0.12;
        c.save(); c.translate(ex, ey); c.scale(pul, pul); Art.heartShape(c, 0, 0, 11, '#ff6fa8', '#fff');
        c.rotate(a); c.fillStyle = '#ff6fa8'; c.beginPath(); c.moveTo(24, 0); c.lineTo(14, -7); c.lineTo(14, 7); c.closePath(); c.fill(); c.restore();
      }
    }
    // Pfeil zum Freund, wenn er nicht zu sehen ist
    if (G.role !== 'local') {
      const o = G.players[1 - G.myIdx];
      if (o.here) {
        const sx = o.x + ox, sy = o.y - 20 + oy;
        if (sx < 0 || sx > VIEW_W || sy < 0 || sy > VIEW_H) {
          const cx = VIEW_W / 2, cy = VIEW_H / 2, a = Math.atan2(sy - cy, sx - cx);
          const ex = U.clamp(cx + Math.cos(a) * 1000, 40, VIEW_W - 40), ey = U.clamp(cy + Math.sin(a) * 1000, 60, VIEW_H - 60);
          c.save(); c.translate(ex, ey); c.rotate(a);
          c.fillStyle = o.down ? (Math.floor(t * 4) % 2 ? '#ff3d6e' : '#fff') : HEROES[o.hero].color; c.strokeStyle = '#fff'; c.lineWidth = 3;
          c.beginPath(); c.moveTo(22, 0); c.lineTo(-12, -16); c.lineTo(-6, 0); c.lineTo(-12, 16); c.closePath(); c.fill(); c.stroke();
          c.restore();
        }
      }
    }
    // Tasten-Hilfe in Bildern (die ersten 30 Sekunden)
    if (!(G.bossCard > 0)) G.helpT = (G.helpT == null ? 10 : G.helpT) - dt;
    if (G.helpT > 0 && !(G.bossCard > 0)) {
      c.globalAlpha = Math.min(1, G.helpT);
      const key = (x, y, w, txt) => { Art.rrect(c, x, y, w, 30, 6, '#eee', '#333', 2); c.fillStyle = '#222'; c.font = 'bold 15px sans-serif'; c.textAlign = 'center'; c.fillText(txt, x + w / 2, y + 21); };
      const hx = Input.touchMode ? 20 : VIEW_W - 256, hy = VIEW_H - 232;
      Art.rrect(c, hx - 6, hy - 8, 250, 178, 14, 'rgba(0,0,0,0.5)');
      const local = G.role === 'local';
      if (Input.touchMode) {
        // Handy: Finger zieht den Helden, Tippen = Angriff, ⚡-Knopf = Team-Kraft
        c.font = '30px sans-serif'; c.textAlign = 'center';
        const fx = hx + 40 + Math.sin(t * 2) * 22;
        c.fillText('👆', fx, hy + 50); c.fillStyle = '#fff'; c.font = 'bold 22px sans-serif'; c.fillText('➜', hx + 95, hy + 50);
        c.save(); c.translate(hx + 150 + Math.sin(t * 2) * 10, hy + 62); c.scale(0.55, 0.55); Art.hero(c, 0, 0, { hero: me.hero, fx: 1, moving: true, atkT: 0, inv: 0 }, t); c.restore();
        const tp = (t * 1.5) % 1; c.font = '30px sans-serif'; c.fillText('👆', hx + 40, hy + 118 + (tp < 0.2 ? 6 : 0)); if (tp < 0.35) { c.strokeStyle = '#ffe066'; c.lineWidth = 3; c.beginPath(); c.arc(hx + 34, hy + 92, 8 + tp * 40, 0, Math.PI * 2); c.stroke(); }
        c.fillStyle = '#fff'; c.font = 'bold 22px sans-serif'; c.fillText('➜', hx + 95, hy + 112);
        c.save(); c.translate(hx + 150, hy + 126); c.scale(0.55, 0.55); Art.hero(c, 0, 0, { hero: me.hero, fx: 1, moving: false, atkT: (t * 1.5) % 1, inv: 0 }, t); c.restore();
        key(hx + 196, hy + 98, 40, '⚡');
        c.globalAlpha = 1;
      } else {
      // Laufen
      key(hx + 32, hy, 30, local ? 'W' : '▲'); key(hx, hy + 32, 30, local ? 'A' : '◀'); key(hx + 32, hy + 32, 30, local ? 'S' : '▼'); key(hx + 64, hy + 32, 30, local ? 'D' : '▶');
      c.save(); c.translate(hx + 130, hy + 62); c.scale(0.55, 0.55); Art.hero(c, 0, 0, { hero: me.hero, fx: 1, moving: true, atkT: 0, inv: 0 }, t); c.restore();
      // Angriff
      key(hx, hy + 76, 96, local ? 'Leer / Enter' : 'Leertaste');
      c.save(); c.translate(hx + 130, hy + 126); c.scale(0.55, 0.55); Art.hero(c, 0, 0, { hero: me.hero, fx: 1, moving: false, atkT: (t * 2) % 1, inv: 0 }, t); c.restore();
      // Team
      key(hx + 160, hy + 76, 30, 'E'); Art.padB(c, hx + 207, hy + 91, 13);
      c.fillStyle = `hsl(${(t * 200) % 360},90%,55%)`; c.beginPath(); const bx = hx + 230, by = hy + 74; c.moveTo(bx + 8, by); c.lineTo(bx - 4, by + 18); c.lineTo(bx + 4, by + 18); c.lineTo(bx - 2, by + 34); c.lineTo(bx + 14, by + 12); c.lineTo(bx + 6, by + 12); c.lineTo(bx + 12, by); c.closePath(); c.fill();
      // Gefühls-Blasen
      ['❤️', '👍', '👋'].forEach((e, i) => { key(hx + i * 80, hy + 132, 26, local ? String(i + 1) : String(i + 1)); c.font = '22px sans-serif'; c.textAlign = 'left'; c.fillText(e, hx + i * 80 + 32, hy + 155); });
      c.globalAlpha = 1;
      }
    }
    // Großes Banner
    if (G.banner) {
      const b = G.banner; b.t -= dt;
      const a = Math.min(1, b.t * 2, (3.2 - b.t) * 4);
      c.globalAlpha = Math.max(0, a);
      // Titel springt federnd herein und hat einen Gold-Verlauf
      const kin = Math.min(1, (3.2 - b.t) / 0.4), ob = 1 + 2.2 * Math.pow(kin - 1, 3) + 1.2 * Math.pow(kin - 1, 2), sc = 0.5 + 0.5 * ob;
      c.save(); c.translate(midX, 170); c.scale(sc, sc);
      c.textAlign = 'center'; c.font = 'bold 54px sans-serif'; c.lineWidth = 8; c.strokeStyle = '#000'; c.lineJoin = 'round';
      const gg = c.createLinearGradient(0, -40, 0, 6); gg.addColorStop(0, '#fff6b0'); gg.addColorStop(0.5, '#ffe066'); gg.addColorStop(1, '#ffa62b');
      c.strokeText(b.title, 0, 0); c.fillStyle = gg; c.fillText(b.title, 0, 0); c.lineJoin = 'miter'; c.restore();
      if (b.sub) { c.font = 'bold 30px sans-serif'; c.lineWidth = 6; c.strokeText(b.sub, midX, 215); c.fillStyle = '#fff'; c.fillText(b.sub, midX, 215); }
      c.globalAlpha = 1; if (b.t <= 0) G.banner = null;
    }
    // Boss-Karte: Helden gegen Boss (nur Bilder)
    if (G.bossCard > 0) {
      G.bossCard -= dt; const k = 3.4 - G.bossCard, a = Math.min(1, G.bossCard * 2, k * 3), slide = Math.max(0, 1 - k * 2.5);
      c.save(); c.globalAlpha = a;
      c.fillStyle = 'rgba(10,8,30,0.82)'; c.beginPath(); c.moveTo(0, 262); c.lineTo(VIEW_W, 232); c.lineTo(VIEW_W, 500); c.lineTo(0, 530); c.fill();
      c.strokeStyle = '#ffd23f'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 262); c.lineTo(VIEW_W, 232); c.moveTo(0, 530); c.lineTo(VIEW_W, 500); c.stroke();
      G.players.filter(p => p.here).forEach((p, i) => { c.save(); c.translate(150 + i * 110 - slide * 500, 470); c.scale(1.4, 1.4); Art.hero(c, 0, 0, { hero: p.hero, hat: p.hat, fx: 1, moving: true, atkT: (t * 1.5 + i * 0.5) % 1, inv: 0 }, t + i); c.restore(); });
      const bt = LEVELS[G.lv].boss, sc = { megabot: 1.1, lavarex: 0.85, frostbot: 0.85, krake: 0.75, blitzwolke: 0.7, steingolem: 0.7, kapitaen: 0.75, sandwurm: 0.75, kaiser: 0.8, ufoboss: 0.95 }[bt] || 0.8;
      c.save(); c.translate(760 + slide * 500, 490); c.scale(sc * 0.85, sc * 0.85); try { Art.enemy(c, { type: bt, x: 0, y: 0, z: 0, fx: -1, dirx: -1, diry: 0, id: 1, hp: 1, maxHp: 1, state: Math.floor(t * 2) % 2 ? 'charge' : 'walk', hurt: 0, rage: 0, r: 40 }, t); } catch (e) {} c.restore();
      const vs = 1 + Math.max(0, 0.6 - k) * 2 + Math.sin(t * 10) * 0.04;
      c.save(); c.translate(VIEW_W / 2 - 20, 380); c.scale(vs, vs); c.rotate(-0.08);
      c.font = 'bold 90px sans-serif'; c.textAlign = 'center'; c.lineWidth = 10; c.strokeStyle = '#7a1010'; c.strokeText('VS', 0, 30); c.fillStyle = '#ffd23f'; c.fillText('VS', 0, 30);
      c.restore();
      for (let i = 0; i < 6; i++) { const a2 = t * 2 + i; Art.star(c, VIEW_W / 2 - 20 + Math.cos(a2) * 110, 370 + Math.sin(a2) * 60, 8, 3, '#fff'); }
      c.restore();
    }
  }

  // ---------- Netzwerk-Zustand ----------
  const r1 = v => Math.round(v);
  function snapshot() {
    const ev = G.outEvents; G.outEvents = [];
    return {
      t: 's', lv: G.lv, tm: +G.time.toFixed(2),
      p: G.players.map(p => [r1(p.x), r1(p.y), p.fx, +p.ax.toFixed(2), +p.ay.toFixed(2), p.moving ? 1 : 0, p.hp, p.down ? 1 : 0, +p.rv.toFixed(2), +p.inv.toFixed(2), +p.atkT.toFixed(2), p.tp, p.hero, p.here ? 1 : 0, p.hat, +Math.max(0, p.ride || 0).toFixed(1), p.rideKind === 'fly' ? 1 : 0, p.down ? +(p.downT || 0).toFixed(1) : 0, p.carry || 0, Math.round(p.jz || 0), +(p.ult || 0).toFixed(2), +(p.ultT || 0).toFixed(2), p.ultLen || 3]),
      e: G.enemies.map(e => [e.id, e.type, r1(e.x), r1(e.y), e.fx, e.hurt > 0 ? 1 : 0, e.state, r1(e.z || 0), e.rage ? 1 : 0, e.hp, e.maxHp, +(e.dirx || 0).toFixed(2), +(e.diry || 0).toFixed(2)]),
      s: G.shots.map(s => [s.id, s.kind, r1(s.x), r1(s.y), r1(s.vx), r1(s.vy)]),
      i: G.items.map(i => [i.id, i.type, r1(i.x), r1(i.y)]),
      r: [...G.rocks.values()].map(r => [r.x, r.y]), b: [...G.bushes.keys()], z: [...G.cracks.entries()], c: [...G.cages.values()].map(c => [c.x, c.y, c.hp, c.animal]),
      d: [G.gatesOpen ? 1 : 0, G.plates.map(p => p.on ? 1 : 0), G.flags.map(f => f.on ? 1 : 0), G.portal ? [G.portal.x, G.portal.y, G.portal.open ? 1 : 0] : 0, G.stars, G.starsTotal, G.gems, +G.team.toFixed(2), G.doorOpen ? 1 : 0, G.holds.map(h => h.on ? 1 : 0), G.babies || 0, G.redUp ? 1 : 0, G.bridgeOn ? 1 : 0, [...G.iceblocks.values()].map(b => [b.x, b.y]), G.chain],
      x: [G.delivered, G.ball ? [r1(G.ball.x), r1(G.ball.y), G.ball.gone > 0 ? 1 : 0] : 0, G.score, G.torches.map(q => q.lit ? 1 : 0), G.guard ? [G.guard.hp, G.guard.maxHp, G.guard.hp <= 0 ? 1 : 0] : 0,
          G.wave ? [G.wave.done, G.wave.total, G.wave.pause > 0 ? 1 : 0] : 0, G.simon ? [G.simon.seq, G.simon.prog, +G.simon.showT.toFixed(2), G.simon.ok ? 1 : 0, +G.simon.failT.toFixed(2)] : 0, G.goalDone ? 1 : 0, G.levelGems, G.hatches.map(h => h.open > G.time ? 1 : 0),
          G.paintN ? [...G.paint.values()].join('') : 0, G.herd.map(h => [r1(h.x), r1(h.y), h.kind === 'trici' ? 1 : 0, h.mv ? 1 : 0]), G.kids, [...(G.kidBush || [])], [...(G.digs || new Map()).entries()], G.friendBoss || 0],
      ev,
    };
  }
  function applySnapshot(s) {
    if (s.lv !== G.lv) load(s.lv);
    G.time = s.tm;
    s.p.forEach((a, i) => {
      const p = G.players[i];
      const mine = i === G.myIdx;
      p.carry = a[18] || null;
      p.hero = a[12]; p.here = !!a[13]; p.ult = a[20] || 0; p.ultT = a[21] || 0; p.ultLen = a[22] || 3; if (a[14]) p.hat = a[14]; p.hp = a[6]; p.down = !!a[7]; p.rv = a[8]; p.ride = a[15] || 0; p.rideKind = a[16] ? 'fly' : 'ride'; p.downT = a[17] || 0;
      if (!mine) { p.jz = a[19] || 0; p.tx = a[0]; p.ty = a[1]; p.fx = a[2]; p.ax = a[3]; p.ay = a[4]; p.moving = !!a[5]; p.inv = a[9]; if (a[10] > p.atkT) p.atkT = a[10]; }
      if (mine && p.down) { p.x = a[0]; p.y = a[1]; }
      if (p.tp !== a[11]) { p.tp = a[11]; p.x = p.tx = a[0]; p.y = p.ty = a[1]; p.vx = p.vy = 0; }
    });
    const old = new Map(G.enemies.map(e => [e.id, e]));
    G.enemies = s.e.map(a => {
      let e = old.get(a[0]);
      if (!e) e = { id: a[0], type: a[1], x: a[2], y: a[3], r: ENEMY_DEF[a[1]].r };
      e.tx = a[2]; e.ty = a[3]; e.fx = a[4]; e.hurt = a[5] ? 0.2 : 0; e.state = a[6]; e.tz = a[7]; e.rage = !!a[8]; e.hp = a[9]; e.maxHp = a[10]; e.dirx = a[11]; e.diry = a[12];
      return e;
    });
    G.shots = s.s.map(a => ({ id: a[0], kind: a[1], x: a[2], y: a[3], vx: a[4], vy: a[5] }));
    G.items = s.i.map(a => ({ id: a[0], type: a[1], x: a[2], y: a[3] }));
    G.rocks = new Map(s.r.map(a => [key(a[0], a[1]), { x: a[0], y: a[1] }]));
    G.bushes = new Map(s.b.map(k => [k, true]));
    G.cracks = new Map(s.z || []);
    G.cages = new Map(s.c.map(a => [key(a[0], a[1]), { x: a[0], y: a[1], hp: a[2], animal: a[3] }]));
    const d = s.d; G.gatesOpen = !!d[0]; d[1].forEach((v, i) => { if (G.plates[i]) G.plates[i].on = !!v; }); d[2].forEach((v, i) => { if (G.flags[i]) G.flags[i].on = !!v; });
    G.portal = d[3] ? { x: d[3][0], y: d[3][1], open: !!d[3][2] } : null; G.stars = d[4]; G.starsTotal = d[5]; if (d[6] > G.gems && G.gems >= 0) Bank.add(d[6] - G.gems); G.gems = d[6]; G.team = d[7]; G.doorOpen = !!d[8]; (d[9] || []).forEach((v, i) => { if (G.holds[i]) G.holds[i].on = !!v; }); G.babies = d[10] || 0; if (Array.isArray(d[14])) G.chain = d[14]; chainFix(); G.redUp = d[11] !== 0; G.bridgeOn = !!d[12]; if (d[13]) G.iceblocks = new Map(d[13].map(a => [key(a[0], a[1]), { x: a[0], y: a[1] }]));
    const x = s.x;
    if (x) {
      G.delivered = x[0];
      if (x[1] && G.ball) { G.ball.tx = x[1][0]; G.ball.ty = x[1][1]; G.ball.gone = x[1][2] ? 1 : 0; }
      G.score = x[2]; (x[3] || []).forEach((v, i) => { if (G.torches[i]) G.torches[i].lit = !!v; });
      if (x[4] && G.guard) { G.guard.hp = x[4][0]; G.guard.maxHp = x[4][1]; }
      if (x[5]) G.wave = Object.assign(G.wave || {}, { done: x[5][0], total: x[5][1], pause: x[5][2] ? 1 : 0 });
      if (x[6] && G.simon) { G.simon.seq = x[6][0]; G.simon.prog = x[6][1]; G.simon.showT = x[6][2]; G.simon.ok = !!x[6][3]; G.simon.failT = x[6][4]; }
      if (x[7] && !G.goalDone) { G.goalDone = true; G.goalDoneT = 0; }
      if (x[10] && G.paintN) { let i = 0; for (const k of G.paint.keys()) G.paint.set(k, +x[10][i++] || 0); }
      G.herd = (x[11] || []).map((a, i) => { const o = G.herd[i] || {}; return Object.assign(o, { tx: a[0], ty: a[1], x: o.x == null ? a[0] : o.x, y: o.y == null ? a[1] : o.y, kind: a[2] ? 'trici' : 'baby', mv: !!a[3] }); });
      if (x[12]) G.kids = x[12]; if (x[13]) G.kidBush = new Set(x[13]); if (x[14]) G.digs = new Map(x[14]); G.friendBoss = x[15] || null;
      G.levelGems = x[8] || 0; (x[9] || []).forEach((v, i) => { if (G.hatches[i]) G.hatches[i].open = v ? G.time + 0.2 : 0; });
    }
    for (const ev of s.ev) handleEvent(ev);
  }
  // Client: weiche Bewegung zwischen den Snapshots
  function smooth(dt) {
    const k = Math.min(1, dt * 14);
    for (const e of G.enemies) { if (e.tx == null) continue; e.x = U.lerp(e.x, e.tx, k); e.y = U.lerp(e.y, e.ty, k); e.z = U.lerp(e.z || 0, e.tz || 0, k); }
    for (const s of G.shots) { s.x += s.vx * dt; s.y += s.vy * dt; }
    for (const h of G.herd || []) if (h.tx != null) { h.x = U.lerp(h.x, h.tx, k); h.y = U.lerp(h.y, h.ty, k); }
    if (G.ball && G.ball.tx != null) { if (Math.hypot(G.ball.tx - G.ball.x, G.ball.ty - G.ball.y) > 150) { G.ball.x = G.ball.tx; G.ball.y = G.ball.ty; } G.ball.x = U.lerp(G.ball.x, G.ball.tx, k); G.ball.y = U.lerp(G.ball.y, G.ball.ty, k); }
    const o = G.players[1 - G.myIdx];
    if (Math.hypot(o.tx - o.x, o.ty - o.y) > 200) { o.x = o.tx; o.y = o.ty; }
    if (G.role === 'client' || G.role === 'host') { o.x = U.lerp(o.x, o.tx, k); o.y = U.lerp(o.y, o.ty, k); if (o.atkT > 0) o.atkT = Math.max(0, o.atkT - dt * 5); }
    G.time += dt;
    if (G.dorf) G.dorf.st += dt;
    if (G.strikes && G.strikes.length) updateStrikes(dt);
    if (G.goalDone) G.goalDoneT += dt;
  }
  function isFree(x, y) { return !boxHits(x, y - 10, 13, 9); }
  return { isFree, create, load, controlPlayer, attack, special, emote, updateWorld, render, snapshot, applySnapshot, smooth, get G() { return G; } };
})();
