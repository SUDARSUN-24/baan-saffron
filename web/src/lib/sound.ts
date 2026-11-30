/** Tiny WebAudio chimes, no audio files. Browsers only allow sound after a user gesture, so call unlock() from a click. */
let ctx: AudioContext | null = null;

export function unlockSound() {
  try {
    ctx ??= new (window.AudioContext || (window as any).webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return true;
  } catch { return false; }
}

function tone(freq: number, start: number, dur: number, gain = 0.18) {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine';
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, ctx.currentTime + start);
  g.gain.linearRampToValueAtTime(gain, ctx.currentTime + start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
  o.connect(g).connect(ctx.destination);
  o.start(ctx.currentTime + start);
  o.stop(ctx.currentTime + start + dur + 0.05);
}

/** New order: bright three-note chime. */
export function chimeOrder() { tone(880, 0, 0.35); tone(1175, 0.14, 0.35); tone(1568, 0.28, 0.5); }
/** Waiter call: two soft bell notes. */
export function chimeCall() { tone(660, 0, 0.4, 0.15); tone(990, 0.18, 0.55, 0.15); }
