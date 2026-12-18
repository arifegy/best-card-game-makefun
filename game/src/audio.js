// audio.js — tiny WebAudio synth for TIDEBINDER. No audio files, starts after first interaction.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, delay = 0, slideTo = null) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export function playDealSound() { tone(520, 0.09, 'triangle', 0.06, 0, 760); }
export function playCardSound() { tone(340, 0.14, 'triangle', 0.12, 0, 620); tone(880, 0.1, 'sine', 0.05, 0.05); }
export function playChainSound() { [660, 880, 1100].forEach((f, i) => tone(f, 0.12, 'sine', 0.09, i * 0.07)); }
export function playClashSound() { tone(140, 0.28, 'sawtooth', 0.1, 0, 60); tone(90, 0.3, 'square', 0.06, 0.02, 45); }
export function playHurtSound() { tone(220, 0.25, 'sawtooth', 0.09, 0, 110); }
export function playWinSound() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.12, i * 0.14)); }
export function playLoseSound() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.11, i * 0.16)); }
export function playClickSound() { tone(700, 0.05, 'sine', 0.05); }
