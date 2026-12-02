// =====================================================================
//  ÂM THANH — tổng hợp trực tiếp bằng Web Audio API, không cần file ngoài
// =====================================================================
const SFX = { ac: null, out: null, on: store.get('apex_sound', true), last: {} };
function audioInit() {
  if (SFX.ac) { if (SFX.ac.state === 'suspended') SFX.ac.resume(); return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ac = new AC(); SFX.ac = ac;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(ac.destination);
    SFX.out = ac.createGain(); SFX.out.gain.value = SFX.on ? 0.7 : 0; SFX.out.connect(comp);
    SFX.musicBus = ac.createGain(); SFX.musicBus.gain.value = 0.32; SFX.musicBus.connect(SFX.out);
    const len = ac.sampleRate * 1.5, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    SFX.noise = buf;
    musicUpdate(true);
  } catch (e) { SFX.ac = null; }
}
window.addEventListener('pointerdown', audioInit); window.addEventListener('keydown', audioInit);
function soundToggle(v) { SFX.on = v != null ? v : !SFX.on; store.set('apex_sound', SFX.on); if (SFX.out) SFX.out.gain.value = SFX.on ? 0.7 : 0; }
function env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
function tone(type, f0, f1, dur, peak, at = 0, dest) {
  const ac = SFX.ac; if (!ac || !SFX.on) return; const t = ac.currentTime + at;
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  env(g, t, 0.005, peak, dur); o.connect(g); g.connect(dest || SFX.out); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, ftype, f0, f1, peak, q = 1, at = 0, dest) {
  const ac = SFX.ac; if (!ac || !SFX.on) return; const t = ac.currentTime + at;
  const s = ac.createBufferSource(); s.buffer = SFX.noise; s.playbackRate.value = 0.8 + Math.random() * 0.4;
  const f = ac.createBiquadFilter(); f.type = ftype; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  const g = ac.createGain(); env(g, t, 0.004, peak, dur); s.connect(f); f.connect(g); g.connect(dest || SFX.out); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
function throttle(k, ms) { const now = performance.now(); if (now - (SFX.last[k] || 0) < ms) return false; SFX.last[k] = now; return true; }
Object.assign(SFX, {
  swing(lvl = 0) { noise(0.12 + lvl * 0.05, 'bandpass', 1800 - lvl * 200, 350, 0.32 + lvl * 0.08, 1.4); },
  hit(hz = 1, crit = false) { if (!throttle('hit', 35)) return; if (hz <= 0.5) { tone('square', 1300, 900, 0.06, 0.12); noise(0.05, 'highpass', 3500, 2500, 0.2); } else { tone('sine', 150 * (hz > 1.3 ? 1.2 : 1), 55, 0.13, 0.55); noise(0.06, 'bandpass', 2400, 800, 0.32, 0.8); } if (crit) tone('triangle', 1250, 1900, 0.16, 0.18, 0.01); },
  boom(sz = 1) { if (!throttle('boom', 60)) return; tone('sine', 85, 32, 0.35 * sz + 0.15, 0.7 * Math.min(1, sz)); noise(0.45 * sz + 0.1, 'lowpass', 900, 90, 0.5 * Math.min(1, sz)); },
  thud(s = 0.6) { tone('sine', 130, 50, 0.16, 0.45 * s); noise(0.08, 'lowpass', 600, 120, 0.3 * s); },
  dash() { noise(0.18, 'bandpass', 500, 1900, 0.22, 1.2); },
  charge(l) { tone('triangle', 280 + l * 220, 380 + l * 260, 0.14, 0.2); tone('sine', 560 + l * 440, 760 + l * 520, 0.1, 0.08, 0.03); },
  fire(p) { if (p) { tone('sawtooth', 300, 80, 0.25, 0.25); noise(0.25, 'bandpass', 1500, 300, 0.35, 1); } else if (throttle('fire', 50)) { tone('triangle', 620, 280, 0.07, 0.16); noise(0.04, 'highpass', 2500, 1500, 0.12); } },
  hurt(pct) { if (!throttle('hurt', 90)) return; tone('square', 320, 110, 0.16, 0.12 + Math.min(0.2, pct * 0.006)); noise(0.1, 'lowpass', 1400, 300, 0.25); },
  roar() { const ac = SFX.ac; if (!ac || !SFX.on) return; const t = ac.currentTime; const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain(); o.type = 'sawtooth'; o2.type = 'sawtooth'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(70, t + 1.3); o2.frequency.setValueAtTime(123, t); o2.frequency.exponentialRampToValueAtTime(66, t + 1.3); f.type = 'lowpass'; f.frequency.value = 700; lfo.frequency.value = 18; lg.gain.value = 300; lfo.connect(lg); lg.connect(f.frequency); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4); o.connect(f); o2.connect(f); f.connect(g); g.connect(SFX.out); [o, o2, lfo].forEach((x) => { x.start(t); x.stop(t + 1.5); }); noise(1.3, 'lowpass', 500, 120, 0.45, 0.7); },
  alarm() { if (!throttle('alarm', 400)) return; tone('square', 880, 870, 0.09, 0.12); tone('square', 660, 650, 0.12, 0.12, 0.12); },
  tick() { if (!throttle('tick', 160)) return; tone('sine', 1500, 1400, 0.04, 0.07); },
  spit() { if (!throttle('spit', 80)) return; noise(0.12, 'bandpass', 900, 500, 0.2, 2); },
  zap() { if (!throttle('zap', 80)) return; tone('square', 1800, 300, 0.12, 0.1); noise(0.08, 'highpass', 4000, 3000, 0.15); },
  whoosh(g = 0.3) { if (!throttle('whoosh', 60)) return; noise(0.22, 'bandpass', 400, 1600, g, 1); },
  potion() { [600, 800, 1050].forEach((f, i) => tone('sine', f, f * 1.02, 0.12, 0.14, i * 0.08)); },
  pickup() { if (!throttle('pick', 60)) return; tone('sine', 900, 1400, 0.09, 0.12); },
  breakP() { noise(0.35, 'lowpass', 2500, 200, 0.6, 0.7); tone('sine', 110, 45, 0.4, 0.5); tone('triangle', 900, 1400, 0.2, 0.12, 0.1); },
  clear() { [523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f, 0.18, 0.14, i * 0.09)); },
  portal() { [392, 523, 659, 784].forEach((f, i) => tone('sine', f, f * 1.5, 0.35, 0.12, i * 0.05)); },
  chest() { tone('square', 200, 150, 0.08, 0.15); [659, 880, 1175].forEach((f, i) => tone('triangle', f, f, 0.25, 0.15, 0.12 + i * 0.1)); },
  click() { tone('sine', 1100, 900, 0.04, 0.07); },
});
document.addEventListener('click', (e) => { if (e.target && e.target.closest && e.target.closest('button')) SFX.click(); });

// ---------------- nhạc nền ----------------
const MUSIC = { key: null, step: 0, timer: null };
const SCALES = [[220, [0, 3, 7, 10]], [196, [0, 1, 5, 7]], [233, [0, 4, 7, 11]], [174.6, [0, 1, 4, 7]], [207.6, [0, 3, 7, 9]]];
const PROG = [0, 5, 3, 7];
function musicUpdate(force) {
  const mode = SCENE !== 'game' ? 'camp' : W.boss && !W.boss.dead ? 'boss' : 'hunt';
  const mi = SCENE === 'game' && W.map ? W.map.idx : 0;
  const key = mode + mi;
  if (!force && MUSIC.key === key) return;
  MUSIC.key = key; MUSIC.mode = mode; MUSIC.mi = mi; MUSIC.step = 0;
  if (!MUSIC.timer) MUSIC.timer = setInterval(musicTick, 250);
}
function musicTick() {
  const ac = SFX.ac; if (!ac || !SFX.on || document.hidden) return;
  const st = MUSIC.step++, mode = MUSIC.mode;
  const [root, sc] = mode === 'camp' ? [196, [0, 4, 7, 11]] : SCALES[MUSIC.mi];
  const bar = Math.floor(st / 16), deg = PROG[bar % 4];
  const bus = SFX.musicBus, t = ac.currentTime + 0.02;
  if (st % 16 === 0) {
    for (const k of [0, 1, 2]) {
      const f = root * Math.pow(2, (deg + sc[k]) / 12) * (k === 0 ? 0.5 : 1);
      for (const det of [-4, 4]) { const o = ac.createOscillator(), fl = ac.createBiquadFilter(), g = ac.createGain(); o.type = mode === 'boss' ? 'sawtooth' : 'triangle'; o.frequency.value = f; o.detune.value = det; fl.type = 'lowpass'; fl.frequency.value = mode === 'boss' ? 900 : 600; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + 4.2); o.connect(fl); fl.connect(g); g.connect(bus); o.start(t); o.stop(t + 4.3); }
    }
  }
  if (mode !== 'camp' && st % 4 === 2 && Math.random() < (mode === 'boss' ? 0.9 : 0.5)) { const f = root * 2 * Math.pow(2, (deg + pick(sc)) / 12); tone('sine', f, f, 0.4, 0.05, 0, bus); }
  if (mode === 'boss') {
    if (st % 4 === 0) { tone('sine', 110, 40, 0.22, 0.5, 0, bus); }
    if (st % 4 === 2) noise(0.05, 'highpass', 6000, 5000, 0.12, 1, 0, bus);
    if (st % 16 === 12 || st % 16 === 14) tone('sine', 90, 40, 0.18, 0.35, 0, bus);
  } else if (mode === 'hunt') {
    if (st % 8 === 0) tone('sine', 90, 45, 0.18, 0.25, 0, bus);
    if (st % 8 === 6) noise(0.05, 'bandpass', 2500, 2000, 0.08, 2, 0, bus);
  } else if (st % 3 === 0 && Math.random() < 0.6) noise(0.04, 'bandpass', 3000 + Math.random() * 2000, 2000, 0.05, 3, 0, bus);
}
