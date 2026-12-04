// audio.js — one job: tiny WebAudio bleeps, no audio files.
// Created lazily on first user gesture; M toggles mute.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.08, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    scanDone() { tone(660, 0.12, 'sine', 0.09); setTimeout(() => tone(990, 0.18, 'sine', 0.09), 110); },
    scanTick() { tone(880, 0.05, 'square', 0.025); },
    mine() { tone(190, 0.07, 'triangle', 0.08, 120); },
    hit() { tone(120, 0.18, 'sawtooth', 0.12, 55); },
    dock() { tone(520, 0.1, 'sine', 0.08); setTimeout(() => tone(780, 0.16, 'sine', 0.08), 100); },
    win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'sine', 0.09), i * 140)); },
    lose() { [320, 240, 160].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'sawtooth', 0.07), i * 180)); },
    click() { tone(700, 0.05, 'sine', 0.05); },
  };
}
