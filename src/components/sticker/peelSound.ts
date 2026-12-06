// Synthesised vinyl-peel sound: a sticky crackle and hiss whose loudness follows
// how fast the sticker is being pulled, plus a short rip when it comes off and a
// soft pat when it snaps back down. No audio files needed.

export interface PeelSound {
  /** Call on a user gesture (pointerdown) so the browser lets audio start. */
  wake(): void;
  /** Peel speed in sticker widths per second; 0 for silence. */
  speed(v: number): void;
  rip(): void;
  pat(): void;
  /** Celebration: a rising bell arpeggio with sparkles and firework pops. */
  congrats(): void;
  dispose(): void;
}

export function createPeelSound(): PeelSound {
  let ctx: AudioContext | null = null;
  let hiss: GainNode | null = null;
  let band: BiquadFilterNode | null = null;
  let noise: AudioBuffer | null = null;

  const build = () => {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    // Continuous sticky hiss.
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 700;
    band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 2200;
    band.Q.value = 0.7;
    hiss = ctx.createGain();
    hiss.gain.value = 0;
    src.connect(hp).connect(band).connect(hiss).connect(ctx.destination);
    src.start();
  };

  /** A short burst of filtered noise with an exponential tail. */
  const burst = (dur: number, gain: number, type: BiquadFilterType, from: number, to = from, q = 1) => {
    if (!ctx || !noise) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(ctx.destination);
    src.start(t, Math.random() * 1.5);
    src.stop(t + dur + 0.02);
  };

  /** A bell-like note: a sine with a quieter overtone, quick attack, long ring. */
  const bell = (freq: number, at: number, gain: number, dur = 1.2) => {
    if (!ctx) return;
    const t = ctx.currentTime + at;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    out.connect(ctx.destination);
    for (const [mult, type, g] of [
      [1, 'triangle', 1],
      [2, 'sine', 0.35],
      [3.01, 'sine', 0.12],
    ] as const) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = freq * mult;
      const og = ctx.createGain();
      og.gain.value = g;
      o.connect(og).connect(out);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
  };

  /** A firework: a thump, then a scatter of crackles. */
  const pop = (at: number) => {
    if (!ctx) return;
    window.setTimeout(() => {
      burst(0.18, 0.5, 'lowpass', 600, 80);
      for (let i = 0; i < 10; i++) {
        window.setTimeout(() => burst(0.02 + Math.random() * 0.03, 0.05 + Math.random() * 0.12, 'highpass', 3000 + Math.random() * 4000), 120 + Math.random() * 700);
      }
    }, at * 1000);
  };

  return {
    wake() {
      if (!ctx) build();
      if (ctx?.state === 'suspended') void ctx.resume();
    },
    speed(v) {
      if (!ctx || !hiss || !band) return;
      const s = Math.min(Math.max(v, 0), 6);
      const t = ctx.currentTime;
      hiss.gain.setTargetAtTime(Math.min(0.22, s * 0.07), t, 0.04);
      band.frequency.setTargetAtTime(1600 + s * 550, t, 0.05);
      // Adhesive letting go in little ticks: more of them the faster you pull.
      if (s > 0.15 && Math.random() < s * 0.12) burst(0.012 + Math.random() * 0.02, 0.08 + Math.random() * 0.18, 'highpass', 2500 + Math.random() * 3000);
    },
    rip() {
      burst(0.32, 0.45, 'bandpass', 3800, 700, 0.8);
      burst(0.05, 0.3, 'highpass', 4000);
    },
    pat() {
      burst(0.08, 0.35, 'lowpass', 900, 200);
    },
    congrats() {
      if (!ctx) return;
      // C major, up and over the octave: C5 E5 G5 C6, then a G5/C6/E6 chord.
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(f, i * 0.09, 0.16, 0.9));
      [783.99, 1046.5, 1318.5].forEach((f) => bell(f, 0.42, 0.11, 1.8));
      // Sparkly high pings trailing off.
      for (let i = 0; i < 9; i++) bell(2000 + Math.random() * 2400, 0.5 + i * 0.09 + Math.random() * 0.05, 0.035, 0.4);
      // Timed with the fireworks overlay's launches.
      [0.55, 0.95, 1.4, 1.9].forEach(pop);
    },
    dispose() {
      void ctx?.close();
      ctx = null;
    },
  };
}
