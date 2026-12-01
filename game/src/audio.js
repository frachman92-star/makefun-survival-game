// Ember Isle: tiny WebAudio bleeps, no files. The context starts on the first
// key press so browsers never block it, and M mutes it.
export function makeAudio() {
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

  function tone(freq, dur, type, vol, slide) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, c.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.08, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    osc.connect(gain).connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + dur);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    chop() { tone(180, 0.08, 'square', 0.06, 90); },
    pickup() { tone(660, 0.12, 'sine', 0.07, 990); },
    swing() { tone(300, 0.14, 'sawtooth', 0.04, 120); },
    hit() { tone(140, 0.1, 'square', 0.08, 70); },
    hurt() { tone(220, 0.25, 'sawtooth', 0.09, 90); },
    build() { tone(440, 0.1, 'triangle', 0.08, 660); tone(660, 0.14, 'triangle', 0.07, 880); },
    deny() { tone(160, 0.15, 'square', 0.06, 110); },
    howl() { tone(520, 0.7, 'sine', 0.05, 240); },
    win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.08), i * 130)); },
  };
}
