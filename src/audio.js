import { VOICES, BASS_VOICES, buildTexture } from './voices.js';
import { frequency } from './theory.js';

// Each drum's audible length in seconds; hats are short, open hats ring until choked.
const DRUM_LENGTH = { kick: .38, snare: .24, clap: .26, hat: .06, open: .36 };

// Synthesized voices keep the scaffold sample-free. See voices.js for sound sources.
export class TapeEngine {
  constructor() { this.context = null; this.voices = new Set(); this.settings = {}; this.buffers = new Map(); this.pitchBend = 0; }
  async start(settings) {
    if (!this.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) throw new Error('Web Audio is not supported in this browser.');
      this.initialize(new AudioContext());
    }
    await this.context.resume(); this.update(settings);
  }
  // Accept an OfflineAudioContext as well, so tests render the real audio graph.
  initialize(ctx) {
    this.context = ctx;
    // One cents signal bends existing and future voices without restarting them.
    this.bend = ctx.createConstantSource(); this.bend.offset.value = this.pitchBend * 100; this.bend.start();
    this.bus = ctx.createGain();
    this.filter = ctx.createBiquadFilter(); this.filter.type = 'lowpass'; this.filter.Q.value = 0.5;
    this.compressor = ctx.createDynamicsCompressor(); this.compressor.threshold.value = -18; this.compressor.ratio.value = 4;
    this.master = ctx.createGain(); this.master.gain.value = 0;
    this.bassGain = ctx.createGain(); this.bassGain.gain.value = 0;
    // A dry, centered bass path keeps the fundamental clear under stereo pads.
    this.bassGain.connect(this.compressor);
    this.drumGain = ctx.createGain(); this.drumGain.gain.value = 0; this.drumGain.connect(this.compressor);
    this.reverb = ctx.createConvolver();
    const impulse = ctx.createBuffer(2, ctx.sampleRate * 2.5, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = impulse.getChannelData(c);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.48));
    }
    this.reverb.buffer = impulse; this.wet = ctx.createGain();
    this.bus.connect(this.filter); this.filter.connect(this.compressor);
    this.filter.connect(this.reverb); this.reverb.connect(this.wet); this.wet.connect(this.compressor);
    this.compressor.connect(this.master); this.master.connect(ctx.destination);
  }
  setPitchBend(semitones, when = this.context?.currentTime) {
    this.pitchBend = Number.isFinite(semitones) ? Math.max(-5, Math.min(5, semitones)) : 0;
    if (!this.context) return;
    const parameter = this.bend.offset;
    if (parameter.cancelAndHoldAtTime) parameter.cancelAndHoldAtTime(when);
    else parameter.cancelScheduledValues(when);
    parameter.setTargetAtTime(this.pitchBend * 100, when, .018);
  }
  update(settings) {
    this.settings = { ...settings };
    if (!this.context) return;
    const t = this.context.currentTime;
    this.master.gain.setTargetAtTime(settings.volume / 100 * 0.55, t, 0.03);
    this.filter.frequency.setTargetAtTime(650 + (1 - settings.warmth / 100) ** 2 * 7500, t, 0.08);
    this.wet.gain.setTargetAtTime(settings.space / 100 * 0.6, t, 0.08);
    this.bassGain.gain.setTargetAtTime(settings.bass ? (settings.bassLevel ?? 55) / 100 : 0, t, .03);
    this.drumGain.gain.setTargetAtTime(settings.drums ? (settings.drumLevel ?? 65) / 100 : 0, t, .015);
    for (const voice of this.voices) if (voice.flutter) voice.flutter.gain.setTargetAtTime(settings.wobble * 0.18, t, 0.05);
  }
  playBass(midi, when = this.context.currentTime) {
    this.releaseBass(when);
    if (!this.settings.bass) return null;
    const preset = BASS_VOICES[this.settings.bassVoice] || BASS_VOICES.pad;
    const ctx = this.context, envelope = ctx.createGain(), filter = ctx.createBiquadFilter();
    envelope.gain.setValueAtTime(0, when);
    envelope.gain.linearRampToValueAtTime(preset.peak, when + preset.attack);
    envelope.gain.setTargetAtTime(preset.sustain, when + preset.attack, preset.decay);
    filter.type = 'lowpass'; filter.frequency.setValueAtTime(preset.cutoff, when); filter.Q.value = preset.resonance ?? .5;
    if (preset.endCutoff) filter.frequency.exponentialRampToValueAtTime(preset.endCutoff, when + (preset.sweep ?? .18));
    filter.connect(envelope); envelope.connect(this.bassGain);
    const nodes = [envelope, filter];
    const sources = preset.layers.map(([type, level]) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = type; osc.frequency.value = frequency(midi); this.bend.connect(osc.detune); gain.gain.value = level;
      osc.connect(gain); gain.connect(filter); nodes.push(gain); osc.start(when); return osc;
    });
    const pitchTargets = sources.map(source => source.detune);
    const voice = { layer: 'bass', midi, pitchTargets, sources, nodes, envelope, when, releaseAt: Infinity, preset };
    sources[0].onended = () => {
      this.voices.delete(voice);
      voice.pitchTargets.forEach(target => this.bend.disconnect(target));
      sources.forEach(source => source.disconnect()); nodes.forEach(node => node.disconnect());
    };
    this.voices.add(voice);
    if (preset.natural) this.release(voice, when + preset.natural);
    return voice;
  }
  releaseBass(when = this.context?.currentTime) {
    for (const voice of this.voices) if (voice.layer === 'bass') this.release(voice, when);
  }
  play(notes, when = this.context.currentTime, duration = null) {
    return notes.map(n => this.createVoice(n, when, duration));
  }
  createVoice(midi, when, duration) {
    const ctx = this.context, type = this.settings.voice;
    const preset = VOICES[type] || VOICES.strings;
    const envelope = ctx.createGain(); envelope.gain.value = 0; envelope.connect(this.bus);
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass';
    filter.frequency.value = preset.cutoff;
    filter.Q.value = preset.resonance || .6;
    const nodes = [filter, envelope];
    const modulation = [];
    if (type === 'shoegaze' || type === 'haunted') {
      const haunted = type === 'haunted';
      const chorus = ctx.createDelay(.1), echo = ctx.createDelay(1), feedback = ctx.createGain(), wet = ctx.createGain();
      const motion = ctx.createOscillator(), depth = ctx.createGain();
      chorus.delayTime.value = haunted ? .035 : .022; echo.delayTime.value = haunted ? .43 : .31; feedback.gain.value = haunted ? .38 : .28; wet.gain.value = haunted ? .48 : .35;
      motion.frequency.value = haunted ? .16 : .3; depth.gain.value = haunted ? .012 : .006; motion.connect(depth); depth.connect(chorus.delayTime);
      filter.connect(envelope); filter.connect(chorus); chorus.connect(wet); chorus.connect(echo);
      echo.connect(feedback); echo.connect(wet);
      if (haunted) {
        const damp = ctx.createBiquadFilter(), pan = ctx.createStereoPanner(), panDepth = ctx.createGain();
        damp.type = 'lowpass'; damp.frequency.value = 1200;
        feedback.connect(damp); damp.connect(echo);
        panDepth.gain.value = .65; motion.connect(panDepth); panDepth.connect(pan.pan);
        wet.connect(pan); pan.connect(envelope); nodes.push(damp, pan, panDepth);
        const breath = ctx.createOscillator(), breathDepth = ctx.createGain();
        breath.frequency.value = .11; breathDepth.gain.value = 350;
        breath.connect(breathDepth); breathDepth.connect(filter.frequency);
        nodes.push(breathDepth); modulation.push(breath); breath.start(when);
      } else { feedback.connect(echo); wet.connect(envelope); }
      nodes.push(chorus,echo,feedback,wet,depth); modulation.push(motion); motion.start(when);
    } else if (['electric','vibes','wurli'].includes(type)) {
      const tremolo = ctx.createGain(), pan = ctx.createStereoPanner();
      const lfo = ctx.createOscillator(), depth = ctx.createGain(), panDepth = ctx.createGain();
      tremolo.gain.value = type === 'vibes' ? .7 : .8; depth.gain.value = type === 'vibes' ? .3 : .2; panDepth.gain.value = type === 'electric' ? .5 : .35; lfo.frequency.value = type === 'vibes' ? 5.3 : type === 'wurli' ? 4.8 : 4.2;
      lfo.connect(depth); depth.connect(tremolo.gain); lfo.connect(panDepth); panDepth.connect(pan.pan);
      if (type === 'wurli') {
        const drive = ctx.createWaveShaper();
        drive.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 1.8) / Math.tanh(1.8));
        drive.oversample = '2x'; filter.connect(drive); drive.connect(tremolo); nodes.push(drive);
      } else filter.connect(tremolo);
      tremolo.connect(pan); pan.connect(envelope);
      nodes.push(tremolo, pan, depth, panDepth); modulation.push(lfo); lfo.start(when);
    } else filter.connect(envelope);
    if (type === 'brass') {
      filter.frequency.setValueAtTime(350, when);
      filter.frequency.exponentialRampToValueAtTime(preset.cutoff, when + (duration ? Math.min(.06, duration * .5) : .16));
      filter.frequency.setTargetAtTime(1500, when + (duration ? Math.min(.06, duration * .5) : .16), .18);
    }
    if (type === 'poly') {
      // A slow opening sweep, then a gentle filter drift while the chord is held.
      const sweep = duration ? Math.min(.05, duration * .4) : .7;
      filter.frequency.setValueAtTime(380, when);
      filter.frequency.setTargetAtTime(preset.cutoff, when, sweep / 2);
      const drift = ctx.createOscillator(), driftDepth = ctx.createGain();
      drift.frequency.value = .21; driftDepth.gain.value = 600;
      drift.connect(driftDepth); driftDepth.connect(filter.frequency);
      nodes.push(driftDepth); modulation.push(drift); drift.start(when);
    }
    if (type === 'orchestra') {
      filter.frequency.setValueAtTime(600, when);
      filter.frequency.exponentialRampToValueAtTime(preset.cutoff, when + (duration ? Math.min(.1, duration * .6) : .5));
    }
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.8 + Math.random() * 0.7;
    const flutter = ctx.createGain(); flutter.gain.value = this.settings.wobble * 0.18; lfo.connect(flutter);
    const texture = buildTexture(ctx, midi, VOICES[type] ? type : 'strings', when, filter, flutter, this.buffers);
    const sources = [...texture.sources, ...modulation, lfo];
    texture.pitchTargets.forEach(target => this.bend.connect(target));
    nodes.push(...texture.nodes, flutter);
    lfo.start(when);
    // Short arp notes keep the same tone but use a faster onset, including pads.
    const attack = duration !== null ? Math.min(preset.attack, duration * .2, .025) : preset.attack;
    envelope.gain.setValueAtTime(0, when); envelope.gain.linearRampToValueAtTime(preset.level, when + attack);
    envelope.gain.setTargetAtTime(preset.level * preset.sustain, when + attack, preset.decay);
    const voice = { midi, pitchTargets: texture.pitchTargets, envelope, flutter, sources, nodes, preset, when, releaseAt: Infinity };
    sources[0].onended = () => {
      this.voices.delete(voice);
      voice.pitchTargets.forEach(target => this.bend.disconnect(target));
      sources.forEach(source => source.disconnect()); nodes.forEach(node => node.disconnect());
    };
    this.voices.add(voice);
    if (duration !== null) {
      // Keep rapid notes distinct rather than stacking a quarter-second tail on each.
      const tail = Math.min(preset.release, .25, Math.max(.012, duration * .65));
      this.release(voice, when + Math.max(duration, attack + .001), tail);
    }
    else if (preset.natural) this.release(voice, when + preset.natural, .15);
    return voice;
  }
  release(voice, when = this.context.currentTime, tail = voice.preset.release) {
    // A key-up or voice switch must supersede an already scheduled arp/decay end.
    if (when >= voice.releaseAt) return;
    voice.releaseAt = when;
    const gain = voice.envelope.gain;
    if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(when);
    else { gain.cancelScheduledValues(when); gain.setValueAtTime(gain.value, when); }
    gain.setTargetAtTime(0, when, tail / 5);
    for (const source of voice.sources) source.stop(when + tail);
  }
  // Chord changes release the pitched layers; drum tails have their own lifetime.
  releaseAll(when = this.context?.currentTime) { for (const v of this.voices) if (v.layer !== 'drum') this.release(v, when); }
  releaseDrums(when = this.context?.currentTime) { for (const v of this.voices) if (v.layer === 'drum') this.release(v, when, .025); }
  noiseBuffer() {
    if (!this.buffers.has('drum-noise')) {
      const ctx = this.context, buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.buffers.set('drum-noise', buffer);
    }
    return this.buffers.get('drum-noise');
  }
  playDrum(kind, when = this.context.currentTime, velocity = 1) {
    if (!this.settings.drums || !DRUM_LENGTH[kind]) return null;
    const ctx = this.context, envelope = ctx.createGain(), sources = [], nodes = [envelope], length = DRUM_LENGTH[kind];
    // A closed hat chokes a ringing open hat, as on a real hi-hat stand.
    if (kind === 'hat') for (const v of this.voices) if (v.layer === 'drum' && v.kind === 'open' && v.when < when) this.release(v, when, .02);
    envelope.connect(this.drumGain);
    const strength = Math.max(0, Math.min(1, velocity));
    envelope.gain.setValueAtTime(0, when); envelope.gain.linearRampToValueAtTime(strength, when + .002);
    envelope.gain.exponentialRampToValueAtTime(.0001, when + length);
    const noise = (type, frequency, Q, shape) => {
      const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
      source.buffer = this.noiseBuffer(); filter.type = type; filter.frequency.value = frequency; filter.Q.value = Q;
      shape(gain.gain);
      source.connect(filter); filter.connect(gain); gain.connect(envelope);
      sources.push(source); nodes.push(filter, gain); source.start(when, Math.random() * .5);
    };
    if (kind === 'kick' || kind === 'snare') {
      const kick = kind === 'kick', body = ctx.createOscillator(), bodyGain = ctx.createGain();
      body.frequency.setValueAtTime(kick ? 145 : 190, when);
      body.frequency.exponentialRampToValueAtTime(kick ? 46 : 135, when + (kick ? .1 : .045));
      bodyGain.gain.setValueAtTime(kick ? .75 : .24, when);
      bodyGain.gain.exponentialRampToValueAtTime(.0001, when + (kick ? .36 : .09));
      body.connect(bodyGain); bodyGain.connect(envelope); sources.push(body); nodes.push(bodyGain); body.start(when);
      noise('highpass', kick ? 1800 : 1100, .7, gain => { gain.setValueAtTime(kick ? .07 : .5, when); gain.exponentialRampToValueAtTime(.0001, when + (kick ? .012 : .19)); });
    } else if (kind === 'clap') {
      // Three quick bursts, then a short room tail.
      noise('bandpass', 1150, 1.4, gain => {
        gain.setValueAtTime(0, when);
        for (const offset of [0, .011, .022]) { gain.setValueAtTime(.9, when + offset); gain.exponentialRampToValueAtTime(.08, when + offset + .009); }
        gain.setValueAtTime(.7, when + .031); gain.exponentialRampToValueAtTime(.0001, when + length - .01);
      });
    } else {
      // Six detuned square waves give the metallic ring; noise adds the sizzle.
      const metal = ctx.createGain(), band = ctx.createBiquadFilter(), high = ctx.createBiquadFilter();
      band.type = 'bandpass'; band.frequency.value = 10000; band.Q.value = .8;
      high.type = 'highpass'; high.frequency.value = 7000;
      metal.gain.setValueAtTime(1.1, when); metal.gain.exponentialRampToValueAtTime(.0001, when + length);
      for (const hz of [263, 400, 421, 474, 587, 845]) {
        const osc = ctx.createOscillator(); osc.type = 'square'; osc.frequency.value = hz;
        osc.connect(band); sources.push(osc); osc.start(when);
      }
      band.connect(high); high.connect(metal); metal.connect(envelope); nodes.push(band, high, metal);
      noise('highpass', 8000, .7, gain => { gain.setValueAtTime(.75, when); gain.exponentialRampToValueAtTime(.0001, when + length); });
    }
    const voice = { layer:'drum', kind, sources, nodes, envelope, pitchTargets:[], when, releaseAt:Infinity, preset:{release:.025} };
    sources[0].onended = () => { this.voices.delete(voice); sources.forEach(source => source.disconnect()); nodes.forEach(node => node.disconnect()); };
    this.voices.add(voice); this.release(voice, when + length + .02);
    return voice;
  }
  panic() {
    this.setPitchBend(0);
    if (!this.context) return;
    const t = this.context.currentTime;
    this.master.gain.cancelScheduledValues(t); this.master.gain.setTargetAtTime(0, t, 0.01);
    for (const v of this.voices) {
      v.envelope.gain.cancelScheduledValues(t); v.envelope.gain.setTargetAtTime(0, t, 0.008);
      v.releaseAt = t;
      for (const source of v.sources) { try { source.stop(t + 0.04); } catch {} }
    }
  }
}
