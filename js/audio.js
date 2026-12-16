// Geräusche, Musik und Vorlesen – alles direkt im Browser erzeugt (keine Dateien nötig)
'use strict';
// Hinweis: bewusst KEINE Sprachausgabe – alle Erklärungen laufen über Bilder und Denkblasen.
const Sound = (() => {
  let ctx = null, master = null, musicGain = null, musicTimer = null, musicOn = true, step = 0, song = null;
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.32; master.connect(ctx.destination);
      musicGain = ctx.createGain(); musicGain.gain.value = 0.22; musicGain.connect(master);
    } catch (e) { ctx = null; }
  }
  function tone(freq, dur, type = 'square', vol = 0.3, slide = 0, delay = 0, dest) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(dest || master); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol = 0.3, filt = 1200, delay = 0) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(); s.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filt;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }
  const SFX = {
    swing: () => { noise(0.12, 0.2, 3000); tone(900, 0.1, 'sine', 0.08, 400); },
    bite:  () => { tone(160, 0.08, 'square', 0.2, -60); noise(0.06, 0.25, 1500); },
    shoot: () => tone(880, 0.12, 'square', 0.15, -500),
    fire:  () => { noise(0.2, 0.2, 900); tone(200, 0.15, 'sawtooth', 0.1, -100); },
    hit:   () => { tone(220, 0.1, 'square', 0.25, -120); noise(0.08, 0.2, 2000); },
    hop:   () => { tone(380, 0.16, 'sine', 0.25, 980); tone(760, 0.1, 'triangle', 0.12, 1200, 0.1); },
    pop:   () => { tone(500, 0.08, 'sine', 0.3, 600); noise(0.15, 0.15, 1500); },
    hurt:  () => { tone(300, 0.25, 'sawtooth', 0.25, -220); },
    coin:  () => { tone(988, 0.08, 'square', 0.15); tone(1319, 0.2, 'square', 0.15, 0, 0.07); },
    star:  () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.25, 'triangle', 0.25, 0, i * 0.08)); },
    heart: () => { tone(660, 0.12, 'sine', 0.3); tone(880, 0.2, 'sine', 0.3, 0, 0.1); },
    bush:  () => noise(0.15, 0.25, 1800),
    down:  () => { [400, 300, 200].forEach((f, i) => tone(f, 0.25, 'triangle', 0.3, 0, i * 0.15)); },
    revive:() => { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.2, 'sine', 0.3, 0, i * 0.07)); },
    gate:  () => { tone(110, 0.6, 'sawtooth', 0.2, 60); noise(0.6, 0.2, 400); },
    click: () => tone(700, 0.05, 'square', 0.12),
    plate: () => tone(440, 0.1, 'triangle', 0.25, 100),
    team:  () => { noise(0.6, 0.4, 600); [262, 330, 392, 523, 659, 784].forEach((f, i) => tone(f, 0.4, 'square', 0.15, 0, i * 0.04)); },
    boss:  () => { tone(80, 0.8, 'sawtooth', 0.3, -30); noise(0.5, 0.3, 300); },
    bounce:() => tone(150, 0.2, 'sine', 0.35, -80),
    cage:  () => { tone(600, 0.06, 'square', 0.2); noise(0.1, 0.15, 4000); },
    free:  () => { [523, 784, 659, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.25, 0, i * 0.1)); },
    win:   () => { [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'square', 0.18, 0, i * 0.13)); },
    paint: () => { tone(500 + Math.random() * 300, 0.06, 'sine', 0.12, 200); },
    torch: () => { noise(0.35, 0.25, 700); tone(180, 0.3, 'sawtooth', 0.08, 200); },
    egg:   () => { tone(700, 0.08, 'sine', 0.25, 300); tone(1050, 0.1, 'sine', 0.2, 0, 0.07); },
    deliver: () => { [659, 784, 988].forEach((f, i) => tone(f, 0.18, 'triangle', 0.25, 0, i * 0.08)); },
    kick:  () => { tone(120, 0.12, 'sine', 0.45, -60); noise(0.05, 0.2, 2500); },
    goal:  () => { noise(1.0, 0.18, 2500); [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.25, 'square', 0.15, 0, i * 0.1)); },
    simon0: () => tone(523, 0.4, 'triangle', 0.35),
    simon1: () => tone(659, 0.4, 'triangle', 0.35),
    simon2: () => tone(784, 0.4, 'triangle', 0.35),
    simon3: () => tone(1047, 0.4, 'triangle', 0.35),
    buzz:  () => { tone(140, 0.35, 'sawtooth', 0.25); tone(147, 0.35, 'sawtooth', 0.2); },
    portal:() => { for (let i = 0; i < 8; i++) tone(300 + i * 120, 0.15, 'sine', 0.2, 200, i * 0.05); },
  };
  function play(name) { init(); if (SFX[name]) SFX[name](); }

  // Abenteuer-Musik: Schlagzeug + Bass + Akkord-Arpeggio + Melodie, je Welt ein eigenes Lied
  const N = n => 440 * Math.pow(2, (n - 69) / 12);   // MIDI-Nummer -> Frequenz
  const SONGS = {
    // Akkorde als Grundton (MIDI), dur/moll, Melodie in 16tel-Schritten (0 = Pause)
    wald: { bpm: 118, chords: [[48, 'dur'], [53, 'dur'], [45, 'moll'], [55, 'dur']],
            mel: [72, 0, 76, 0, 79, 0, 76, 74, 72, 0, 0, 0, 74, 0, 76, 0,  77, 0, 76, 0, 74, 0, 72, 0, 69, 0, 0, 0, 72, 0, 0, 0,
                  72, 0, 76, 0, 79, 0, 81, 79, 76, 0, 0, 0, 74, 0, 72, 0,  74, 0, 76, 0, 74, 0, 71, 0, 72, 0, 0, 0, 0, 0, 0, 0] },
    boss: { bpm: 140, chords: [[45, 'moll'], [45, 'moll'], [41, 'dur'], [43, 'dur']],
            mel: [69, 0, 69, 72, 0, 71, 69, 0, 64, 0, 0, 0, 65, 0, 67, 0,  69, 0, 69, 72, 0, 74, 76, 0, 72, 0, 0, 0, 71, 0, 0, 0,
                  69, 0, 69, 72, 0, 71, 69, 0, 64, 0, 0, 0, 65, 0, 64, 0,  62, 0, 64, 0, 65, 0, 67, 0, 69, 0, 0, 0, 0, 0, 0, 0] },
    lava: { bpm: 126, chords: [[50, 'moll'], [46, 'dur'], [48, 'dur'], [45, 'moll']],
            mel: [74, 0, 0, 77, 0, 0, 74, 0, 72, 0, 70, 0, 69, 0, 0, 0,  70, 0, 0, 72, 0, 0, 74, 0, 77, 0, 76, 0, 74, 0, 0, 0,
                  74, 0, 0, 77, 0, 0, 81, 0, 79, 0, 77, 0, 76, 0, 0, 0,  74, 0, 72, 0, 70, 0, 69, 0, 74, 0, 0, 0, 0, 0, 0, 0] },
    eis:  { bpm: 112, chords: [[53, 'dur'], [57, 'moll'], [50, 'moll'], [48, 'dur']],
            mel: [84, 0, 81, 0, 77, 0, 81, 0, 84, 0, 86, 0, 84, 0, 0, 0,  81, 0, 77, 0, 76, 0, 77, 0, 81, 0, 0, 0, 0, 0, 0, 0,
                  77, 0, 81, 0, 84, 0, 89, 0, 88, 0, 86, 0, 84, 0, 0, 0,  81, 0, 79, 0, 77, 0, 76, 0, 77, 0, 0, 0, 0, 0, 0, 0] },
    burg: { bpm: 132, chords: [[45, 'moll'], [43, 'dur'], [41, 'dur'], [40, 'dur']],
            mel: [69, 0, 72, 0, 76, 0, 74, 72, 71, 0, 67, 0, 69, 0, 0, 0,  71, 0, 72, 0, 74, 0, 72, 71, 69, 0, 0, 0, 64, 0, 0, 0,
                  69, 0, 72, 0, 76, 0, 79, 0, 77, 0, 76, 0, 74, 0, 0, 0,  72, 0, 71, 0, 69, 0, 68, 0, 69, 0, 0, 0, 0, 0, 0, 0] },
    meer: { bpm: 100, chords: [[48, 'dur'], [45, 'moll'], [41, 'dur'], [43, 'dur']],
            mel: [76, 0, 79, 0, 84, 0, 0, 79, 81, 0, 79, 0, 76, 0, 0, 0,  74, 0, 76, 0, 77, 0, 0, 76, 74, 0, 72, 0, 0, 0, 0, 0,
                  76, 0, 79, 0, 84, 0, 0, 86, 84, 0, 81, 0, 79, 0, 0, 0,  77, 0, 76, 0, 74, 0, 71, 0, 72, 0, 0, 0, 0, 0, 0, 0] },
    // Dino-Dorf: fröhlicher Hüpf-Walzer-Ersatz (schnell, Dur)
    dorf: { bpm: 136, chords: [[48, 'dur'], [55, 'dur'], [57, 'moll'], [53, 'dur']],
            mel: [79, 0, 79, 81, 79, 0, 76, 0, 72, 0, 76, 0, 79, 0, 0, 0,  81, 0, 81, 83, 81, 0, 79, 0, 76, 0, 79, 0, 81, 0, 0, 0,
                  84, 0, 83, 0, 81, 0, 79, 0, 77, 0, 76, 0, 74, 0, 76, 77,  79, 0, 76, 0, 74, 0, 71, 0, 72, 0, 0, 0, 0, 0, 0, 0] },
    // Wüste: orientalisch angehauchte Moll-Melodie
    wueste: { bpm: 116, chords: [[52, 'moll'], [53, 'dur'], [52, 'moll'], [50, 'moll']],
            mel: [76, 0, 77, 0, 80, 0, 81, 0, 80, 0, 77, 0, 76, 0, 0, 0,  74, 0, 76, 0, 77, 0, 76, 74, 72, 0, 71, 0, 69, 0, 0, 0,
                  76, 0, 77, 0, 80, 0, 81, 0, 83, 0, 81, 0, 80, 0, 77, 0,  76, 0, 74, 0, 72, 0, 71, 0, 76, 0, 0, 0, 0, 0, 0, 0] },
    // Piraten-Bucht: schunkelnder Seemanns-Tanz
    pirat: { bpm: 126, chords: [[50, 'moll'], [45, 'dur'], [50, 'moll'], [45, 'dur']],
            mel: [74, 0, 74, 76, 77, 0, 74, 0, 81, 0, 79, 0, 77, 0, 76, 0,  73, 0, 73, 74, 76, 0, 73, 0, 79, 0, 77, 0, 76, 0, 0, 0,
                  74, 0, 74, 76, 77, 0, 79, 0, 81, 0, 82, 0, 81, 0, 79, 0,  77, 0, 76, 0, 73, 0, 76, 0, 74, 0, 0, 0, 0, 0, 0, 0] },
    tempel: { bpm: 112, chords: [[45, 'moll'], [48, 'dur'], [43, 'dur'], [45, 'moll']],
            mel: [69, 0, 0, 72, 0, 74, 0, 0, 76, 0, 74, 0, 72, 0, 0, 0,  67, 0, 0, 69, 0, 72, 0, 0, 74, 0, 72, 0, 69, 0, 0, 0,
                  69, 0, 0, 72, 0, 74, 0, 0, 79, 0, 76, 0, 74, 0, 72, 0,  74, 0, 72, 0, 69, 0, 67, 0, 69, 0, 0, 0, 0, 0, 0, 0] },
    wolken: { bpm: 120, chords: [[53, 'dur'], [50, 'moll'], [46, 'dur'], [48, 'dur']],
            mel: [81, 0, 84, 0, 89, 0, 88, 0, 86, 0, 84, 0, 81, 0, 0, 0,  82, 0, 81, 0, 79, 0, 77, 0, 79, 0, 81, 0, 79, 0, 0, 0,
                  81, 0, 84, 0, 89, 0, 91, 0, 89, 0, 88, 0, 86, 0, 84, 0,  82, 0, 79, 0, 76, 0, 79, 0, 77, 0, 0, 0, 0, 0, 0, 0] },
    weltall: { bpm: 104, chords: [[50, 'moll'], [46, 'dur'], [53, 'dur'], [48, 'dur']],
            mel: [74, 0, 0, 0, 81, 0, 0, 0, 79, 0, 77, 0, 76, 0, 0, 0,  74, 0, 0, 0, 70, 0, 0, 0, 72, 0, 74, 0, 77, 0, 0, 0,
                  81, 0, 0, 0, 84, 0, 0, 0, 82, 0, 81, 0, 79, 0, 0, 0,  77, 0, 76, 0, 74, 0, 72, 0, 74, 0, 0, 0, 0, 0, 0, 0] },
  };
  function chordNotes(root, kind) { return kind === 'dur' ? [root, root + 4, root + 7] : [root, root + 3, root + 7]; }
  function kick(t) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + 0.2); }
  function hat(t, v) {
    const len = Math.floor(ctx.sampleRate * 0.04), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = ctx.createBufferSource(); s.buffer = buf; const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000;
    const g = ctx.createGain(); g.gain.value = v; s.connect(f); f.connect(g); g.connect(musicGain); s.start(t);
  }
  function snare(t) {
    const len = Math.floor(ctx.sampleRate * 0.12), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    const s = ctx.createBufferSource(); s.buffer = buf; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800;
    const g = ctx.createGain(); g.gain.value = 0.35; s.connect(f); f.connect(g); g.connect(musicGain); s.start(t);
  }
  function note(t, freq, dur, type, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + dur + 0.05);
  }
  let nextT = 0;
  function tick() {
    if (!ctx || !song || !musicOn) return;
    const sg = SONGS[song] || SONGS.wald, st = 60 / sg.bpm / 4;
    if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.05;
    while (nextT < ctx.currentTime + 0.25) {
      const i = step % 64, beat = i % 16, ch = sg.chords[Math.floor(i / 16)], notes = chordNotes(ch[0], ch[1]);
      if (beat % 4 === 0) kick(nextT);
      if (beat === 4 || beat === 12) snare(nextT);
      if (beat % 2 === 0) hat(nextT, beat % 4 === 2 ? 0.12 : 0.06);
      if (beat % 4 === 0 || beat === 6 || beat === 14) note(nextT, N(notes[0] - 12), st * 2.5, 'triangle', 0.45);
      note(nextT, N(notes[beat % 3] + 12), st * 0.9, 'sine', 0.08);
      const m = sg.mel[i]; if (m) note(nextT, N(m), st * 2.2, 'square', 0.07);
      step++; nextT += st;
    }
    musicTimer = setTimeout(tick, 60);
  }
  function music(name) {
    init();
    if (song === name) return;
    song = name; step = 0; nextT = 0; clearTimeout(musicTimer);
    if (name) tick();
  }
  function toggleMusic() { musicOn = !musicOn; if (musicOn) { const s = song; song = null; music(s); } else clearTimeout(musicTimer); return musicOn; }

  return { init, play, music, toggleMusic, get musicOn() { return musicOn; } };
})();
