/**
 * Synthesized airhorn (no audio files): stacked detuned sawtooth waves through
 * a low-pass filter, in the classic BWAAA-BWA-BWA-BWAAAAA rhythm.
 * Only ever called from a click, so browsers allow the AudioContext.
 */
export function playAirhorn(): void {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  const ctx = new Ctx();
  const master = ctx.createGain();
  master.gain.value = 0.18;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 2400;
  filter.connect(master).connect(ctx.destination);

  const blasts: Array<[start: number, length: number]> = [
    [0, 0.32],
    [0.4, 0.12],
    [0.56, 0.12],
    [0.72, 0.9],
  ];
  const t0 = ctx.currentTime + 0.02;
  for (const [start, length] of blasts) {
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t0 + start);
    env.gain.linearRampToValueAtTime(1, t0 + start + 0.02);
    env.gain.setValueAtTime(1, t0 + start + length - 0.05);
    env.gain.linearRampToValueAtTime(0, t0 + start + length);
    env.connect(filter);
    for (const freq of [370, 373, 466, 555]) {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq * 0.92, t0 + start);
      osc.frequency.linearRampToValueAtTime(freq, t0 + start + 0.05);
      osc.connect(env);
      osc.start(t0 + start);
      osc.stop(t0 + start + length + 0.02);
    }
  }
  setTimeout(() => ctx.close(), 2500);
}
