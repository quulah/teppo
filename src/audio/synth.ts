export interface PatternSet {
  bpm: number;
  /** Schedule everything for one sixteenth note starting at `time`. */
  schedule(step: number, time: number): void;
}

const FLOOR = 0.0001;

export interface ToneOptions {
  type: OscillatorType;
  freq: number;
  start: number;
  dur: number;
  gain: number;
  attack?: number;
  /** Seconds of decay at the end; defaults to everything after the attack. */
  release?: number;
  freqEnd?: number;
  detune?: number;
  lowpass?: number;
  /** Sweeps the low-pass cutoff to this value over the note. */
  lowpassEnd?: number;
  q?: number;
}

export interface NoiseOptions {
  filter: BiquadFilterType;
  freq: number;
  start: number;
  dur: number;
  gain: number;
  freqEnd?: number;
  q?: number;
  attack?: number;
  release?: number;
}

function envelope(
  param: AudioParam,
  start: number,
  dur: number,
  peak: number,
  attack = 0.005,
  release = dur - attack,
): void {
  const holdUntil = Math.max(start + attack, start + dur - release);
  param.setValueAtTime(FLOOR, start);
  param.linearRampToValueAtTime(peak, start + attack);
  param.setValueAtTime(peak, holdUntil);
  param.exponentialRampToValueAtTime(FLOOR, start + dur);
}

function makeFilter(
  ctx: BaseAudioContext,
  type: BiquadFilterType,
  freq: number,
  q: number | undefined,
  start: number,
  freqEnd: number | undefined,
  end: number,
): BiquadFilterNode {
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(freq, start);
  if (freqEnd) filter.frequency.exponentialRampToValueAtTime(freqEnd, end);
  if (q !== undefined) filter.Q.value = q;
  return filter;
}

export function tone(ctx: BaseAudioContext, dest: AudioNode, o: ToneOptions): void {
  const end = o.start + o.dur;
  const osc = ctx.createOscillator();
  osc.type = o.type;
  osc.frequency.setValueAtTime(o.freq, o.start);
  if (o.freqEnd) osc.frequency.exponentialRampToValueAtTime(o.freqEnd, end);
  if (o.detune) osc.detune.value = o.detune;
  const env = ctx.createGain();
  envelope(env.gain, o.start, o.dur, o.gain, o.attack, o.release);
  const filter = o.lowpass
    ? makeFilter(ctx, 'lowpass', o.lowpass, o.q, o.start, o.lowpassEnd, end)
    : null;
  if (filter) {
    osc.connect(filter);
    filter.connect(env);
  } else {
    osc.connect(env);
  }
  env.connect(dest);
  osc.onended = () => {
    osc.disconnect();
    filter?.disconnect();
    env.disconnect();
  };
  osc.start(o.start);
  osc.stop(end + 0.05);
}

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  let buffer = noiseBuffers.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noiseBuffers.set(ctx, buffer);
  }
  return buffer;
}

export function noise(ctx: BaseAudioContext, dest: AudioNode, o: NoiseOptions): void {
  const end = o.start + o.dur;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx);
  src.loop = true;
  const filter = makeFilter(ctx, o.filter, o.freq, o.q, o.start, o.freqEnd, end);
  const env = ctx.createGain();
  envelope(env.gain, o.start, o.dur, o.gain, o.attack, o.release);
  src.connect(filter);
  filter.connect(env);
  env.connect(dest);
  src.onended = () => {
    src.disconnect();
    filter.disconnect();
    env.disconnect();
  };
  src.start(o.start);
  src.stop(end + 0.05);
}
