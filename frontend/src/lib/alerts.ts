let ctx: AudioContext | null = null;

export function unlockAudio() {
  if (typeof window === "undefined") return;
  if (!ctx) ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
}

/** Two-tone siren, ~2.4s */
export function playSiren() {
  try {
    unlockAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 6; i++) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "square";
      o.frequency.value = i % 2 ? 660 : 880;
      g.gain.setValueAtTime(0.0001, now + i * 0.4);
      g.gain.exponentialRampToValueAtTime(0.15, now + i * 0.4 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.4 + 0.38);
      o.connect(g).connect(ctx.destination);
      o.start(now + i * 0.4);
      o.stop(now + i * 0.4 + 0.4);
    }
    navigator.vibrate?.([300, 100, 300, 100, 300]);
  } catch {
    /* ignore */
  }
}

export function playChime() {
  try {
    unlockAudio();
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 1046;
    g.gain.setValueAtTime(0.1, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.5);
  } catch {
    /* ignore */
  }
}
