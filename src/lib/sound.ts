// A small wooden instrument. Light mode plays a major scale, dark mode a minor one.

const MAJOR = [0, 2, 4, 7, 9];
const MINOR = [0, 3, 5, 7, 10];
const ROOTS = [55, 60, 53, 58]; // one key per scene, as MIDI notes
const MIN_GAP = 0.065; // seconds between notes while the knight is moving fast

let ctx: AudioContext | null = null;
let out: AudioNode;
let knock: AudioBuffer;
let lastAt = 0;

const noise = (seconds: number, fade: number) => {
  const buffer = ctx!.createBuffer(1, ctx!.sampleRate * seconds, ctx!.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** fade;
  return buffer;
};

/** Must first be called from a click or key press, or the browser keeps it silent. */
export const startSound = () => {
  if (!ctx) {
    ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.value = 0.32;
    const room = ctx.createConvolver();
    room.buffer = noise(1.4, 3);
    const wet = ctx.createGain();
    wet.gain.value = 0.25;
    const limit = ctx.createDynamicsCompressor();
    master.connect(limit);
    master.connect(room).connect(wet).connect(limit);
    limit.connect(ctx.destination);
    out = master;
    knock = noise(0.03, 2);
  }
  return ctx.resume();
};

/** Plays step `degree` of the scene's scale. `pan` runs from -1 (left) to 1 (right). */
export const playNote = (degree: number, scene: number, dark: boolean, pan = 0, delay = 0) => {
  if (!ctx || ctx.state !== 'running') return;
  const at = ctx.currentTime + delay;
  if (!delay) {
    if (at - lastAt < MIN_GAP) return;
    lastAt = at;
  }
  const scale = dark ? MINOR : MAJOR;
  const midi = ROOTS[scene] + 12 * Math.floor(degree / scale.length) + scale[degree % scale.length];
  const hz = 440 * 2 ** ((midi - 69) / 12);

  const side = ctx.createStereoPanner();
  side.pan.value = pan * 0.6;
  side.connect(out);

  // A struck bar: the note, plus a quick overtone two octaves up.
  for (const [ratio, level, length] of [[1, 0.5, 0.7], [4, 0.12, 0.12]]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = hz * ratio;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain).connect(side);
    osc.start(at);
    osc.stop(at + length);
  }
  const tap = ctx.createBufferSource();
  const tapGain = ctx.createGain();
  tap.buffer = knock;
  tapGain.gain.value = 0.12;
  tap.connect(tapGain).connect(side);
  tap.start(at);
};
