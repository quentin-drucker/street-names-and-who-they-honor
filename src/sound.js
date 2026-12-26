// Glass, flame and a quiet kiln, all synthesized.
let ctx, out, on = true;
const SCALE = [0, 2, 4, 7, 9];

/** Browsers allow sound only after a gesture, so this is called from one. */
export function wake() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  if (!window.AudioContext) return;
  ctx = new AudioContext();
  out = ctx.createGain(); out.gain.value = on ? .55 : 0;
  const squash = ctx.createDynamicsCompressor(); out.connect(squash).connect(ctx.destination);
  const kiln = noise(true), low = filter('lowpass', 170), g = ctx.createGain();
  g.gain.value = .035; kiln.connect(low).connect(g).connect(out); kiln.start();
}
export function setSound(v) { on = v; if (ctx) out.gain.setTargetAtTime(v ? .55 : 0, ctx.currentTime, .05); }

let hiss;
function noise(loop) {
  if (!hiss) { hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = !!loop; return s;
}
function filter(type, f, q = .7) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }

/** A glass bar struck once. Long streets ring low, short ones high; `pan` follows the street across the screen. */
export function ping(length, pan = 0, level = 1) {
  if (!ctx || !on) return;
  const t = ctx.currentTime, step = Math.round(Math.max(0, 14 - 3.6 * Math.log2(Math.max(1, length))));
  const f = 330 * 2 ** ((SCALE[step % 5] + 12 * Math.floor(step / 5)) / 12);
  const p = ctx.createStereoPanner(); p.pan.value = Math.max(-.8, Math.min(.8, pan)); p.connect(out);
  for (const [ratio, amp, ring] of [[1, .2, 1.7], [2.76, .09, .8], [5.4, .045, .32], [8.93, .02, .14]]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = f * ratio * (1 + (Math.random() - .5) * .003);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp * level, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + ring);
    o.connect(g).connect(p); o.start(t); o.stop(t + ring + .05);
  }
  const s = noise(), b = filter('bandpass', 2600, .6), g = ctx.createGain();
  b.frequency.exponentialRampToValueAtTime(500, t + .5);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.05 * level, t + .04); g.gain.exponentialRampToValueAtTime(.0001, t + .55);
  s.connect(b).connect(g).connect(p); s.start(t, Math.random()); s.stop(t + .6);
}

/** Bare copper: a dull tap. */
export function tap() {
  if (!ctx || !on) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(210, t); o.frequency.exponentialRampToValueAtTime(130, t + .08);
  g.gain.setValueAtTime(.11, t); g.gain.exponentialRampToValueAtTime(.0001, t + .11);
  o.connect(g).connect(out); o.start(t); o.stop(t + .12);
}
