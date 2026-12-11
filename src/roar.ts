// A Godzilla-style roar synthesized on the fly: no audio files, nothing to fetch.
// Pitch-swept saw growl through a waveshaper, plus bandpassed noise for the rasp,
// both wobbled by an LFO so it sounds like a throat, not a synth line.

let ctx: AudioContext | null = null;

// Called from a user gesture (the shake button), where creating the context is allowed.
export function playRoarNow(): void {
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  playRoar(ctx);
}

export function playRoar(ctx: AudioContext): void {
  const t0 = ctx.currentTime + 0.02;
  const dur = 1.6;

  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(65, t0);
  osc.frequency.exponentialRampToValueAtTime(160, t0 + 0.25);
  osc.frequency.exponentialRampToValueAtTime(90, t0 + 0.9);
  osc.frequency.exponentialRampToValueAtTime(45, t0 + dur);

  const shaper = ctx.createWaveShaper();
  shaper.curve = growlCurve();

  const lfo = ctx.createOscillator();
  lfo.type = 'square';
  lfo.frequency.setValueAtTime(28, t0);
  lfo.frequency.linearRampToValueAtTime(14, t0 + dur);
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.value = 0.35;
  lfo.connect(lfoDepth);

  const noise = ctx.createBufferSource();
  noise.buffer = breathBuffer(ctx);
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.setValueAtTime(300, t0);
  band.frequency.exponentialRampToValueAtTime(900, t0 + 0.3);
  band.frequency.exponentialRampToValueAtTime(250, t0 + dur);
  band.Q.value = 1.2;
  const breathGain = ctx.createGain();
  breathGain.gain.value = 0.5;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.exponentialRampToValueAtTime(0.9, t0 + 0.12);
  env.gain.setValueAtTime(0.9, t0 + 0.7);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  lfoDepth.connect(env.gain);

  const master = ctx.createGain();
  master.gain.value = 0.4;

  osc.connect(shaper);
  shaper.connect(env);
  noise.connect(band);
  band.connect(breathGain);
  breathGain.connect(env);
  env.connect(master);
  master.connect(ctx.destination);

  osc.start(t0);
  osc.stop(t0 + dur);
  lfo.start(t0);
  lfo.stop(t0 + dur);
  noise.start(t0);
  noise.stop(t0 + dur);
}

function growlCurve(): Float32Array<ArrayBuffer> {
  const n = 256;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    curve[i] = Math.tanh(3 * x);
  }
  return curve;
}

function breathBuffer(ctx: AudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}