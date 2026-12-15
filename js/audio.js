// Geräusche, Musik und Vorlesen – alles direkt im Browser erzeugt (keine Dateien nötig)
'use strict';
const Sound = (() => {
  let ctx = null, master = null, musicGain = null, musicTimer = null, musicOn = true, step = 0, song = null;
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
      musicGain = ctx.createGain(); musicGain.gain.value = 0.18; musicGain.connect(master);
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
    swing: () => noise(0.12, 0.25, 3000),
    shoot: () => tone(880, 0.12, 'square', 0.15, -500),
    fire:  () => { noise(0.2, 0.2, 900); tone(200, 0.15, 'sawtooth', 0.1, -100); },
    hit:   () => { tone(220, 0.1, 'square', 0.25, -120); noise(0.08, 0.2, 2000); },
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
    portal:() => { for (let i = 0; i < 8; i++) tone(300 + i * 120, 0.15, 'sine', 0.2, 200, i * 0.05); },
  };
  function play(name) { init(); if (SFX[name]) SFX[name](); }

  // Einfache fröhliche Abenteuer-Musik (Akkordfolgen + Melodie), je Welt anders
  const SONGS = {
    wald:  { bpm: 132, bass: [130.8, 130.8, 174.6, 196], mel: [523, 0, 659, 784, 659, 0, 523, 587, 698, 0, 659, 587, 523, 0, 392, 440] },
    boss:  { bpm: 150, bass: [110, 110, 103.8, 98], mel: [440, 0, 440, 523, 0, 494, 440, 0, 330, 0, 349, 392, 0, 415, 440, 0] },
    lava:  { bpm: 140, bass: [146.8, 146.8, 130.8, 110], mel: [587, 0, 698, 587, 523, 0, 440, 523, 587, 0, 880, 784, 698, 0, 587, 0] },
    eis:   { bpm: 120, bass: [174.6, 130.8, 146.8, 164.8], mel: [698, 0, 880, 0, 1047, 880, 784, 0, 659, 0, 698, 784, 880, 0, 698, 0] },
    all:   { bpm: 128, bass: [98, 116.5, 130.8, 87.3], mel: [392, 466, 587, 0, 523, 466, 392, 0, 349, 392, 466, 0, 587, 523, 466, 0] },
    menu:  { bpm: 110, bass: [130.8, 196, 220, 174.6], mel: [784, 0, 659, 0, 784, 880, 784, 0, 659, 0, 587, 0, 523, 0, 0, 0] },
  };
  function tick() {
    if (!ctx || !song || !musicOn) return;
    const s = SONGS[song], beat = 60 / s.bpm / 2;
    const m = s.mel[step % s.mel.length];
    if (m) tone(m, beat * 0.9, 'square', 0.12, 0, 0, musicGain);
    if (step % 4 === 0) tone(s.bass[Math.floor(step / 4) % s.bass.length], beat * 3.5, 'triangle', 0.35, 0, 0, musicGain);
    if (step % 2 === 1) { /* hi-hat */ }
    step++;
    musicTimer = setTimeout(tick, beat * 1000);
  }
  function music(name) {
    init();
    if (song === name) return;
    song = name; step = 0; clearTimeout(musicTimer);
    if (name) tick();
  }
  function toggleMusic() { musicOn = !musicOn; if (musicOn) { const s = song; song = null; music(s); } else clearTimeout(musicTimer); return musicOn; }

  // Vorlesen für Leseanfänger (deutsche Stimme des Browsers)
  let voice = null, speakOn = true;
  function pickVoice() {
    const vs = speechSynthesis.getVoices();
    voice = vs.find(v => /de(-|_)DE/i.test(v.lang) && /female|anna|katja|hedda|petra|vicki|marlene/i.test(v.name)) || vs.find(v => /^de/i.test(v.lang)) || null;
  }
  if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function say(text, interrupt = true) {
    if (!speakOn || !('speechSynthesis' in window)) return;
    try {
      if (interrupt) speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'de-DE'; if (voice) u.voice = voice; u.rate = 0.95; u.pitch = 1.1;
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  function toggleSpeak() { speakOn = !speakOn; if (!speakOn) speechSynthesis.cancel(); return speakOn; }
  return { init, play, music, toggleMusic, say, toggleSpeak, get musicOn() { return musicOn; }, get speakOn() { return speakOn; } };
})();
