import { frequency } from './theory.js';

export const BASS_VOICES = {
  pad: { name: 'Warm pad', description: 'Soft attack. A warm root that stays underneath.', attack: .055, peak: .24, sustain: .19, decay: .15, release: .18, cutoff: 650, layers: [['sine', .75], ['triangle', .25]] },
  sub: { name: 'Round sub', description: 'Pure, deep, and steady. Best felt on headphones.', attack: .012, peak: .25, sustain: .22, decay: .12, release: .16, cutoff: 240, layers: [['sine', 1]] },
  acid: { name: 'Acid', description: 'A squelchy resonant filter that snaps shut on each new chord.', attack: .004, peak: .17, sustain: .13, decay: .22, release: .1, cutoff: 2400, endCutoff: 260, sweep: .22, resonance: 5, layers: [['sawtooth', .85], ['square', .15]] },
  pluck: { name: 'Muted pluck', description: 'A short, woody hit on each new chord.', attack: .005, peak: .3, sustain: 0, decay: .25, release: .09, cutoff: 1500, endCutoff: 220, natural: 2, layers: [['triangle', .6], ['sine', .3], ['sawtooth', .1]] },
};

// One catalog drives the picker, persisted IDs, and audio envelopes.
// These are original synthesized textures, not sampled instrument emulations.
export const VOICES = {
  strings: { name: 'Soft strings', family: 'Tape originals', description: 'Detuned saws with a slow, soft bow.', attack: .22, decay: .4, sustain: .85, release: .5, level: .10, cutoff: 4200 },
  flute: { name: 'Dusty flute', family: 'Tape originals', description: 'A rounded fundamental with a little breath.', attack: .09, decay: .2, sustain: .85, release: .3, level: .15, cutoff: 2400 },
  choir: { name: 'Ghost choir', family: 'Tape originals', description: 'Hollow harmonics through a vowel-like resonance.', attack: .16, decay: .4, sustain: .8, release: .7, level: .13, cutoff: 1800, resonance: 2.8 },
  felt: { name: 'Felt piano', family: 'Keys & plucks', description: 'A soft hammer, muted overtones, and a gentle decay.', attack: .008, decay: 1.5, sustain: 0, release: .35, level: .19, cutoff: 2600, natural: 7 },
  electric: { name: 'Worn electric piano', family: 'Keys & plucks', description: 'Bell-like FM tines with a slow stereo tremolo.', attack: .006, decay: 2.2, sustain: 0, release: .45, level: .17, cutoff: 5200, natural: 9 },
  musicbox: { name: 'Music box', family: 'Keys & plucks', description: 'High, glassy tines with a sparkling metallic decay.', attack: .003, decay: 1.25, sustain: 0, release: .65, level: .16, cutoff: 10000, natural: 6 },
  guitar: { name: 'Dusty guitar', family: 'Keys & plucks', description: 'Muted string harmonics with a tiny pick transient.', attack: .004, decay: .65, sustain: 0, release: .2, level: .19, cutoff: 3300, natural: 4 },
  organ: { name: 'Reed organ', family: 'Air & atmosphere', description: 'Woody reeds, breath, and gently uneven tuning.', attack: .1, decay: .3, sustain: .92, release: .4, level: .12, cutoff: 2400 },
  glass: { name: 'Bowed glass', family: 'Air & atmosphere', description: 'Fragile sine harmonics that bloom into a long shimmer.', attack: 1.1, decay: .5, sustain: .8, release: 1.6, level: .16, cutoff: 6500 },
  clouds: { name: 'Granular clouds', family: 'Air & atmosphere', description: 'Overlapping grains of a generated tone, slowly drifting in stereo.', attack: .75, decay: .8, sustain: .8, release: 1.4, level: .18, cutoff: 5000 },
  orchestra: { name: 'Cassette orchestra', family: 'Air & atmosphere', description: 'Layered string and brass colors with a softened tape swell.', attack: .32, decay: .5, sustain: .8, release: .8, level: .12, cutoff: 3600 },
  vibes: { name: 'Velvet vibraphone', family: 'Keys & plucks', description: 'Soft metal bars with a slow motor tremolo.', attack: .006, decay: 1.45, sustain: 0, release: .55, level: .19, cutoff: 6000, natural: 7 },
  wurli: { name: 'Wurli reeds', family: 'Keys & plucks', description: 'Barking electric reeds with soft drive and tremolo.', attack: .006, decay: 1.2, sustain: 0, release: .3, level: .15, cutoff: 3200, natural: 6 },
  brass: { name: 'Analog brass', family: 'Air & atmosphere', description: 'Warm synth horns that swell through a rounded filter.', attack: .16, decay: .35, sustain: .75, release: .55, level: .12, cutoff: 2600, resonance: 1.2 },
  marimba: { name: 'Wooden marimba', family: 'Keys & plucks', description: 'Hollow wood, a soft mallet, and a short ringing tail.', attack: .004, decay: .48, sustain: 0, release: .18, level: .2, cutoff: 5000, natural: 3 },
  reverse: { name: 'Reverse piano', family: 'Air & atmosphere', description: 'Piano-like harmonics swell backward, then dissolve.', attack: .85, decay: .28, sustain: 0, release: .35, level: .2, cutoff: 4200, natural: 1.7 },
  accordion: { name: 'Wandering accordion', family: 'Air & atmosphere', description: 'Breathy, gently beating reeds in a worn bellows.', attack: .1, decay: .35, sustain: .85, release: .35, level: .11, cutoff: 3000, resonance: 1.1 },
  bowls: { name: 'Singing bowls', family: 'Air & atmosphere', description: 'Long metallic blooms with slowly beating overtones.', attack: .055, decay: 2.8, sustain: 0, release: 1.2, level: .18, cutoff: 6500, natural: 12 },
  haunted: { name: 'Haunted tape', family: 'Air & atmosphere', description: 'A hollow choir, wandering pitch, and echoes from the next room.', attack: .65, decay: .7, sustain: .78, release: 1.8, level: .12, cutoff: 1700, resonance: 1.8 },
  kalimba: { name: 'Kalimba', family: 'Keys & plucks', description: 'Warm metal tines and a soft thumb click, a little out of tune.', attack: .003, decay: 1.1, sustain: 0, release: .4, level: .2, cutoff: 6000, natural: 3 },
  harp: { name: 'Harp', family: 'Keys & plucks', description: 'Plucked strings that ring out. Try it with a wide arp.', attack: .002, decay: 2.4, sustain: 0, release: .6, level: .26, cutoff: 7500, natural: 3.2 },
  poly: { name: 'Poly synth', family: 'Synths', description: 'Detuned saws opening through a slow, resonant filter sweep.', attack: .18, decay: .6, sustain: .82, release: .9, level: .1, cutoff: 3200, resonance: 2.4 },
  shoegaze: { name: 'Shoegaze guitar', family: 'Air & atmosphere', description: 'Slow guitar-like swells, drifting chorus, and hazy echoes.', attack: .7, decay: .6, sustain: .8, release: 1.5, level: .14, cutoff: 3400 },
};

function randomSequence(seed) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}

// Granulate a procedurally generated harmonic source. Hann windows and wrapped
// writes make a seamless three-second stereo loop without a JS grain timer.
function cloudBuffer(ctx, midi) {
  const sampleRate = 24000, length = sampleRate * 3;
  const buffer = ctx.createBuffer(2, length, sampleRate);
  const rand = randomSequence(midi * 997 + 31);
  const hz = frequency(midi);
  const grainSize = Math.round(sampleRate * .14);
  for (let grain = 0; grain < 100; grain++) {
    const start = Math.floor(grain * length / 100 + rand() * 300);
    const sourceOffset = rand() * 2000;
    const pitch = hz * (grain % 7 === 0 ? 2 : 1) * 2 ** ((rand() - .5) * 16 / 1200);
    const pan = rand();
    for (let i = 0; i < grainSize; i++) {
      const phase = 2 * Math.PI * pitch * (i + sourceOffset) / sampleRate;
      const sample = (Math.sin(phase) + .25 * Math.sin(phase * 2) + .1 * Math.sin(phase * 3))
        * .5 * (1 - Math.cos(2 * Math.PI * i / (grainSize - 1))) * .28;
      const index = (start + i) % length;
      buffer.getChannelData(0)[index] += sample * Math.sqrt(1 - pan);
      buffer.getChannelData(1)[index] += sample * Math.sqrt(pan);
    }
  }
  return buffer;
}

// Karplus-Strong plucked string, rendered once per note and cached like the clouds.
// A fractional, linearly interpolated delay keeps every note in tune; the averaging
// filter adds half a sample of delay, so the loop length is compensated for it.
function pluckBuffer(ctx, midi) {
  const sampleRate = 32000, length = Math.floor(sampleRate * 3.4), hz = frequency(midi);
  const buffer = ctx.createBuffer(1, length, sampleRate), out = buffer.getChannelData(0);
  const rand = randomSequence(midi * 131 + 7);
  const period = sampleRate / hz - .5, burst = Math.ceil(period) + 2;
  // Low strings ring longer than high ones.
  const ringSeconds = Math.max(.9, 4.5 - (midi - 48) * .06);
  const loss = Math.pow(.001, 1 / (ringSeconds * hz));
  let smooth = 0, mean = 0;
  for (let n = 0; n < burst; n++) { smooth = smooth * .45 + (rand() * 2 - 1) * .55; out[n] = smooth; mean += smooth / burst; }
  for (let n = 0; n < burst; n++) out[n] -= mean;
  for (let n = burst; n < length; n++) {
    const position = n - period, i = Math.floor(position), f = position - i;
    const a = out[i] * (1 - f) + out[i + 1] * f, b = out[i - 1] * (1 - f) + out[i] * f;
    out[n] = loss * .5 * (a + b);
  }
  let peak = 0;
  for (let n = 0; n < length; n++) peak = Math.max(peak, Math.abs(out[n]));
  if (peak > 0) for (let n = 0; n < length; n++) out[n] *= .8 / peak;
  return buffer;
}
// Keep at most 49 rendered notes per texture so long sessions don't grow memory.
function cachedBuffer(cache, key, make) {
  if (!cache.has(key)) {
    const prefix = key.split('-')[0] + '-', own = [...cache.keys()].filter(k => k.startsWith(prefix));
    if (own.length >= 49) cache.delete(own[0]);
    cache.set(key, make());
  }
  return cache.get(key);
}

export function buildTexture(ctx, midi, id, when, destination, flutter, cache = new Map()) {
  const sources = [], nodes = [], pitchTargets = [];
  const hz = frequency(midi);
  function partial(ratio, amplitude, type = 'sine', detune = 0, decay = null) {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type; osc.frequency.value = hz * ratio; osc.detune.value = detune;
    gain.gain.setValueAtTime(amplitude, when);
    if (decay) gain.gain.setTargetAtTime(0, when, decay);
    pitchTargets.push(osc.detune); flutter.connect(osc.detune); osc.connect(gain); gain.connect(destination);
    sources.push(osc); nodes.push(gain); osc.start(when); return osc;
  }
  function noise(amplitude, decay) {
    const source = ctx.createBufferSource(), gain = ctx.createGain(), filter = ctx.createBiquadFilter();
    if (!cache.has('noise')) {
      const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), data = buffer.getChannelData(0);
      const rand = randomSequence(47);
      for (let i = 0; i < data.length; i++) data[i] = rand() * 2 - 1;
      cache.set('noise', buffer);
    }
    source.buffer = cache.get('noise'); source.loop = true;
    filter.type = 'bandpass'; filter.frequency.value = 1700; filter.Q.value = .7;
    gain.gain.setValueAtTime(amplitude, when);
    if (decay) gain.gain.setTargetAtTime(0, when, decay);
    source.connect(filter); filter.connect(gain); gain.connect(destination);
    sources.push(source); nodes.push(filter, gain); source.start(when, (midi % 13) / 13);
  }
  switch (id) {
    case 'strings':
      partial(1, .5, 'sawtooth', -7); partial(1, .5, 'sawtooth', 7); break;
    case 'flute':
      partial(1, .86); partial(2, .1, 'sine', 2); noise(.045); break;
    case 'choir':
      partial(1, .6, 'triangle', -5); partial(1, .32, 'triangle', 5); partial(3, .06); break;
    case 'felt':
      partial(1, .75); partial(2.003, .2, 'sine', 0, 1.1); partial(3.995, .065, 'sine', 0, .35); noise(.12, .018); break;
    case 'electric': {
      const carrier = partial(1, .78);
      partial(2, .16, 'sine', 0, .6);
      const modulator = ctx.createOscillator(), depth = ctx.createGain();
      modulator.frequency.value = hz * 1.002; pitchTargets.push(modulator.detune);
      depth.gain.setValueAtTime(hz * 1.5, when); depth.gain.setTargetAtTime(hz * .06, when, .22);
      modulator.connect(depth); depth.connect(carrier.frequency);
      sources.push(modulator); nodes.push(depth); modulator.start(when); break;
    }
    case 'musicbox':
      partial(2, .72); partial(2 * 2.756, .18, 'sine', 0, .42); partial(2 * 5.404, .08, 'sine', 0, .16); break;
    case 'guitar':
      [1, 2, 3, 4, 5, 6].forEach((ratio, i) => partial(ratio, [.65,.2,.1,.06,.025,.015][i], 'sine', 0, 1.7 / ratio));
      noise(.16, .01); break;
    case 'organ':
      partial(1, .55, 'square', -3); partial(1, .25, 'triangle', 4); partial(2, .12); partial(3, .04); noise(.045); break;
    case 'glass':
      partial(1, .68, 'sine', -2); partial(1, .18, 'sine', 2); partial(2.001, .1); partial(3.004, .04); break;
    case 'clouds': {
      const source = ctx.createBufferSource(); source.buffer = cachedBuffer(cache, `cloud-${midi}`, () => cloudBuffer(ctx, midi)); source.loop = true;
      pitchTargets.push(source.detune); flutter.connect(source.detune); source.connect(destination); source.start(when);
      sources.push(source); partial(1, .12); break;
    }
    case 'vibes':
      partial(1, .85); partial(4, .12, 'sine', 0, .3); partial(10, .025, 'sine', 0, .08); break;
    case 'wurli':
      partial(1, .65, 'triangle'); partial(2, .24, 'sine', 1, .7); partial(3, .12, 'sine', 0, .25); noise(.025,.012); break;
    case 'brass':
      partial(1, .45, 'sawtooth', -5); partial(1, .4, 'sawtooth', 5); partial(.5, .1, 'triangle'); break;
    case 'marimba':
      partial(1, .85); partial(4, .2, 'sine', 0, .12); partial(10, .04, 'sine', 0, .035); noise(.025,.01); break;
    case 'reverse':
      partial(1, .7); partial(2.003, .22); partial(3.998, .08); partial(6.01, .035); break;
    case 'accordion':
      partial(1, .38, 'sawtooth', -4); partial(1, .22, 'square', 4);
      partial(2, .2, 'sawtooth', 2); partial(.5, .1, 'triangle'); noise(.025); break;
    case 'bowls':
      partial(1, .65, 'sine', -2); partial(1.005, .18); partial(2.71, .18, 'sine', 0, 2.5);
      partial(5.2, .08, 'sine', 0, 1.5); partial(8.6, .025, 'sine', 0, .6); break;
    case 'haunted': {
      partial(1, .48, 'triangle', -11); partial(1, .3, 'triangle', 9);
      partial(.5, .12); partial(2, .08, 'sine', 5); partial(3.015, .025);
      noise(.035);
      // A little inherent tape drift remains even with the shared Wobble at zero.
      const drift = ctx.createOscillator(), depth = ctx.createGain();
      drift.frequency.value = .17 + (midi % 7) * .013; depth.gain.value = 9;
      drift.connect(depth); pitchTargets.forEach(target => depth.connect(target));
      sources.push(drift); nodes.push(depth); drift.start(when); break;
    }
    case 'shoegaze':
      partial(1, .45, 'triangle', -7); partial(1, .35, 'triangle', 7);
      partial(2, .13, 'sine', 3); partial(3, .06, 'sine', -2); partial(4, .035); break;
    case 'orchestra':
      partial(1, .3, 'sawtooth', -10); partial(1, .3, 'sawtooth', 10);
      partial(2, .2, 'triangle', -4); partial(1, .15, 'square', 3); partial(.5, .05, 'triangle'); break;
    case 'kalimba': {
      // Each tine is tuned slightly differently, like a hand-tuned instrument.
      const offTune = (midi % 5 - 2) * 4;
      partial(1, .8, 'sine', offTune); partial(3.02, .05, 'sine', offTune, .2); partial(5.95, .14, 'sine', offTune, .07);
      noise(.08, .005); break;
    }
    case 'harp': {
      const source = ctx.createBufferSource(); source.buffer = cachedBuffer(cache, `harp-${midi}`, () => pluckBuffer(ctx, midi));
      pitchTargets.push(source.detune); flutter.connect(source.detune); source.connect(destination); source.start(when);
      sources.push(source); break;
    }
    case 'poly':
      partial(1, .34, 'sawtooth', -12); partial(1, .34, 'sawtooth', 12); partial(1, .22, 'sawtooth'); partial(.5, .14, 'square'); break;
    default: throw new Error(`Unknown texture: ${id}`);
  }
  return { sources, nodes, pitchTargets };
}
