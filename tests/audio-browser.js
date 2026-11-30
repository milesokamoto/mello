import { TapeEngine } from '../src/audio.js';
import { VOICES, BASS_VOICES } from '../src/voices.js';
import { RHYTHMS, rhythmHits } from '../src/rhythm.js';
import { frequency, stepDuration } from '../src/theory.js';

const result = document.querySelector('#result');
function assert(value, message) { if (!value) throw new Error(message); }
function rms(data, start, end, sampleRate = 24000) {
  const samples = data.subarray(Math.floor(start * sampleRate), Math.floor(end * sampleRate));
  return Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
}
async function render(id, mode) {
  const ctx = new OfflineAudioContext(2, 24000 * 3, 24000);
  const engine = new TapeEngine(); engine.initialize(ctx);
  engine.update({ voice: id, volume: 80, warmth: 20, wobble: 24, space: 0 });
  if (mode === 'arp') {
    [48, 52, 55, 59, 60].forEach((note, i) => engine.play([note], .01 + i * .1, .065));
  } else {
    engine.play([48, 52, 55, 59, 62], .01);
    engine.releaseAll(.65);
  }
  const buffer = await ctx.startRendering();
  const data = buffer.getChannelData(0);
  assert(data.every(Number.isFinite), `${id}: non-finite samples`);
  const peak = data.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
  assert(peak > .0001 && peak < .99, `${id}: silent or clipping output (${peak})`);
  assert(rms(data, .1, .6) > .00001, `${id}: no musical signal`);
  assert(rms(data, 2.8, 3) < .00001, `${id}: release left sound running`);
  assert(engine.voices.size === 0, `${id}: voice nodes were not cleaned up`);
  result.textContent += `PASS ${VOICES[id].name} / ${mode} / peak ${peak.toFixed(3)} / released cleanly\n`;
}
async function decay(id) {
  const ctx = new OfflineAudioContext(2, 24000 * 5, 24000);
  const engine = new TapeEngine(); engine.initialize(ctx);
  engine.update({ voice: id, volume: 80, warmth: 0, wobble: 0, space: 0 });
  engine.play([60], .01); engine.releaseAll(4.5);
  const data = (await ctx.startRendering()).getChannelData(0);
  const ratio = rms(data, 3.8, 4.2) / rms(data, .1, .4);
  assert(ratio < .25, `${id}: struck note did not decay (${ratio})`);
  result.textContent += `PASS ${VOICES[id].name} / natural decay ratio ${ratio.toFixed(3)}\n`;
}
async function bassCheck(mode, bassVoice = 'pad') {
  const ctx = new OfflineAudioContext(2, 24000 * 2, 24000);
  const engine = new TapeEngine(); engine.initialize(ctx);
  engine.update({ voice: 'felt', bassVoice, volume: 100, warmth: 20, wobble: 24, space: 0, bass: mode !== 'disabled', bassLevel: mode === 'muted' ? 0 : 100 });
  engine.playBass(36, .01);
  if (mode === 'change') engine.playBass(31, .7);
  if (mode === 'arp') {
    for (let i = 0; i < 12; i++) engine.play([[60,64,67,71][i % 4]], .01 + i * .1, .06);
    assert([...engine.voices].filter(v => v.layer === 'bass').length === 1, 'Arp retriggered bass');
  }
  engine.releaseAll(1.4);
  let buffer;
  if (mode === 'panic') {
    const paused = ctx.suspend(.5), rendering = ctx.startRendering();
    await paused; engine.panic(); await ctx.resume(); buffer = await rendering;
  } else buffer = await ctx.startRendering();
  const data = buffer.getChannelData(0);
  assert(data.every(Number.isFinite), `Bass ${mode}: non-finite samples`);
  const peak = data.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
  if (mode === 'disabled' || mode === 'muted') assert(peak === 0, `Bass ${mode}: audible output`);
  else assert(peak > .001 && peak < .99, `Bass ${mode}: silence or clipping`);
  assert(rms(data, 1.85, 2) < .00001, `Bass ${mode}: failed to stop`);
  if (mode === 'panic') assert(rms(data, .7, 1) < .00001, 'Panic did not silence bass');
  if (mode === 'root' || mode === 'change') {
    const start = mode === 'root' ? .4 : 1, end = start + .35;
    let crossings = 0;
    for (let i = Math.floor(start * 24000); i < end * 24000; i++) if (data[i] <= 0 && data[i+1] > 0) crossings++;
    const measured = crossings / (end - start), expected = frequency(mode === 'root' ? 36 : 31);
    assert(Math.abs(measured - expected) / expected < .07, `Bass ${mode}: wrong pitch ${measured}`);
  }
  assert(engine.voices.size === 0, `Bass ${mode}: leaked voice nodes`);
  result.textContent += `PASS ${BASS_VOICES[bassVoice].name} / ${mode} / peak ${peak.toFixed(3)} / clean stop\n`;
}
async function rapidArp(id) {
  const ctx = new OfflineAudioContext(2, 24000 * 2, 24000);
  const engine = new TapeEngine(); engine.initialize(ctx);
  engine.update({ voice:id, volume:100, warmth:20, wobble:24, space:0, bass:true, bassLevel:100, drums:true, drumLevel:100 });
  engine.playBass(36,.01);
  let time = .01;
  for (let step = 0; step < 128; step++) {
    const duration = stepDuration(180,32,60,step);
    engine.play([[48,52,55,59][step % 4]],time,duration * .72);
    time += duration;
  }
  for (let step = 0; step < 16; step++) {
    const when = .01 + step / 12 + (step % 2 ? .05 : 0);
    for (const hit of rhythmHits('fourfloor',step)) engine.playDrum(hit.kind,when,hit.velocity);
  }
  engine.releaseAll(time); engine.releaseDrums(time);
  const data = (await ctx.startRendering()).getChannelData(0);
  assert(data.every(Number.isFinite), `${id}: fast arp invalid samples`);
  const peak = data.reduce((max,value)=>Math.max(max,Math.abs(value)),0);
  assert(peak > .001 && peak < .99, `${id}: fast arp silent or clipping`);
  assert(rms(data,1.8,2) < .00001, `${id}: fast arp failed to stop`);
  assert(engine.voices.size === 0, `${id}: fast arp leaked voices`);
  result.textContent += `PASS ${VOICES[id].name} / 1/128 at 180 BPM + 60% swing + bass + drums / clean stop\n`;
}
async function bassEnvelope(id) {
  const ctx = new OfflineAudioContext(2, 24000 * 3, 24000);
  const engine = new TapeEngine(); engine.initialize(ctx);
  engine.update({voice:'felt',volume:100,warmth:20,wobble:0,space:0,bass:true,bassVoice:id,bassLevel:100});
  engine.playBass(36,.01);
  engine.releaseAll(2.6);
  const data = (await ctx.startRendering()).getChannelData(0);
  const ratio = rms(data,1.5,1.9) / rms(data,.1,.3);
  assert(id === 'pluck' ? ratio < .02 : ratio > .5, `${id}: incorrect bass envelope (${ratio})`);
  assert(engine.voices.size === 0, `${id}: bass envelope leaked nodes`);
  result.textContent += `PASS ${BASS_VOICES[id].name} / ${id === 'pluck' ? 'natural decay' : 'sustained root'}\n`;
}
// Measure the rendered pitch, rather than only inspecting AudioParam values.
function measuredPitch(data, start, end, expected) {
  let best = 0, pitch = 0;
  const from = Math.floor(start * 24000), to = Math.floor(end * 24000);
  for (let hz = expected * .8; hz <= expected * 1.2; hz += .5) {
    const omega = 2 * Math.PI * hz / 24000;
    let real = 0, imaginary = 0;
    for (let i = from; i < to; i++) {
      const window = .5 - .5 * Math.cos(2 * Math.PI * (i - from) / (to - from));
      real += data[i] * window * Math.cos(omega * i);
      imaginary += data[i] * window * Math.sin(omega * i);
    }
    const magnitude = real * real + imaginary * imaginary;
    if (magnitude > best) { best = magnitude; pitch = hz; }
  }
  return pitch;
}
async function pitchBendCheck(id) {
  const ctx = new OfflineAudioContext(2, 24000 * 5, 24000), engine = new TapeEngine();
  engine.initialize(ctx);
  engine.update({voice:id === 'bass' ? 'flute' : id,volume:80,warmth:0,wobble:0,space:0,bass:true,bassVoice:'sub',bassLevel:80});
  const midi = id === 'bass' ? 36 : 48;
  if (id === 'clouds') {
    // Real grains have a deliberately diffuse spectrum. A calibrated source
    // measures pitch through the same granular buffer path; render() above
    // separately checks the actual generated cloud texture.
    const source = ctx.createBuffer(2,24000,24000);
    for (let channel = 0; channel < 2; channel++) {
      const data = source.getChannelData(channel);
      for (let i = 0; i < data.length; i++) data[i] = .3 * Math.sin(2 * Math.PI * frequency(midi) * i / 24000);
    }
    engine.buffers.set(`cloud-${midi}`,source);
  }
  if (id === 'bass') engine.playBass(midi,.01); else engine.play([midi],.01);
  engine.setPitchBend(5,.65); engine.setPitchBend(-5,1.3); engine.setPitchBend(0,1.95);
  assert(engine.voices.size === 1, `${id}: bending retriggered the voice`);
  engine.releaseAll(2.55);
  const data = (await ctx.startRendering()).getChannelData(0);
  assert(data.every(Number.isFinite), `${id}: bend produced invalid samples`);
  for (const [start,end,bend] of [[.25,.55,0],[.85,1.2,5],[1.5,1.85,-5],[2.15,2.45,0]]) {
    const expected = frequency(midi + bend), actual = measuredPitch(data,start,end,expected);
    assert(Math.abs(actual - expected) / expected < .025, `${id}: bend ${bend}, expected ${expected.toFixed(1)} Hz, heard ${actual.toFixed(1)} Hz`);
  }
  assert(engine.voices.size === 0, `${id}: bend voices were not cleaned up`);
  assert(rms(data,4.8,5) < .00001, `${id}: bent note failed to stop`);
  result.textContent += `PASS ${id} / measured 0 → +5 → −5 → 0 semitones / no retrigger / clean stop\n`;
}
// The plucked string must sit on pitch across the keyboard, or chords sound sour.
async function harpTuning(midi) {
  const ctx = new OfflineAudioContext(2, 24000 * 3, 24000), engine = new TapeEngine();
  engine.initialize(ctx);
  engine.update({voice:'harp',volume:80,warmth:0,wobble:0,space:0});
  engine.play([midi],.01); engine.releaseAll(1.2);
  const data = (await ctx.startRendering()).getChannelData(0);
  assert(data.every(Number.isFinite), `Harp ${midi}: invalid samples`);
  const expected = frequency(midi), actual = measuredPitch(data,.1,.5,expected);
  assert(Math.abs(1200 * Math.log2(actual / expected)) < 15, `Harp ${midi}: ${actual.toFixed(2)} Hz, expected ${expected.toFixed(2)} Hz`);
  assert(rms(data,2.8,3) < .00001 && engine.voices.size === 0, `Harp ${midi}: did not stop cleanly`);
  result.textContent += `PASS harp / MIDI ${midi} / within 15 cents of ${expected.toFixed(1)} Hz / clean stop\n`;
}
async function drumVoice(kind) {
  const ctx = new OfflineAudioContext(2, 24000 * 2, 24000), engine = new TapeEngine();
  engine.initialize(ctx);
  engine.update({voice:'felt',volume:100,warmth:100,wobble:0,space:0,drums:true,drumLevel:100});
  engine.playDrum(kind,.01,1);
  const data = (await ctx.startRendering()).getChannelData(0), peak = data.reduce((max,v) => Math.max(max,Math.abs(v)),0);
  assert(data.every(Number.isFinite), `Drum ${kind}: invalid samples`);
  assert(peak > .01 && peak < .99, `Drum ${kind}: silent or clipping (${peak})`);
  assert(rms(data,1.7,2) < .00001 && engine.voices.size === 0, `Drum ${kind}: did not stop cleanly`);
  result.textContent += `PASS drum voice / ${kind} / peak ${peak.toFixed(3)} / clean stop\n`;
}
// A closed hat must cut off a ringing open hat.
async function hatChoke() {
  const render = async choke => {
    const ctx = new OfflineAudioContext(2, 24000, 24000), engine = new TapeEngine();
    engine.initialize(ctx);
    engine.update({voice:'felt',volume:100,warmth:100,wobble:0,space:0,drums:true,drumLevel:100});
    engine.playDrum('open',.01,1);
    if (choke) engine.playDrum('hat',.12,0);
    return (await ctx.startRendering()).getChannelData(0);
  };
  const [free, choked] = [await render(false), await render(true)];
  assert(rms(choked,.2,.36) < rms(free,.2,.36) * .3, 'Closed hat did not choke the open hat');
  result.textContent += 'PASS hats / closed hat chokes open hat\n';
}
async function drumCheck(pattern, mode = 'pattern') {
  const ctx = new OfflineAudioContext(2, 24000 * 3, 24000), engine = new TapeEngine();
  engine.initialize(ctx);
  engine.update({voice:'felt', volume:100, warmth:20, wobble:0, space:0, drums:mode !== 'disabled', drumLevel:mode === 'muted' ? 0 : 100});
  for (let step = 0; step < 16; step++) {
    const when = .01 + step * .125 + (step % 2 ? .075 : 0);
    for (const hit of rhythmHits(pattern,step,{customRhythm: RHYTHMS.backbeat, ...(mode === 'lanes-muted' ? {kick:false,snare:false,clap:false,hat:false} : {})})) engine.playDrum(hit.kind,when,hit.velocity);
  }
  // Changing a chord must preserve both sounding and queued drum hits.
  const releases = [...engine.voices].map(v => v.releaseAt);
  engine.releaseAll(.2); engine.setPitchBend(5,.3);
  assert([...engine.voices].every((v,i) => v.releaseAt === releases[i] && v.pitchTargets.length === 0), 'Chord release or bend affected drums');
  let buffer;
  if (mode === 'panic' || mode === 'off') {
    const paused = ctx.suspend(.5), rendering = ctx.startRendering();
    await paused;
    if (mode === 'panic') engine.panic(); else engine.releaseDrums();
    await ctx.resume(); buffer = await rendering;
  } else buffer = await ctx.startRendering();
  const data = buffer.getChannelData(0), peak = data.reduce((max,v) => Math.max(max,Math.abs(v)),0);
  assert(data.every(Number.isFinite), `Drums ${pattern}/${mode}: invalid samples`);
  if (['disabled','muted','lanes-muted'].includes(mode)) assert(peak === 0, `Drums ${mode}: not silent`);
  else assert(peak > .001 && peak < .99, `Drums ${pattern}/${mode}: silence or clipping`);
  if (['panic','off'].includes(mode)) assert(rms(data,.7,3) < .00001, `Drums ${mode}: future hits survived stop`);
  assert(rms(data,2.8,3) < .00001 && engine.voices.size === 0, `Drums ${pattern}/${mode}: release or cleanup failed`);
  result.textContent += `PASS drums / ${pattern} / ${mode} / peak ${peak.toFixed(3)} / clean stop\n`;
}
document.querySelector('#run').addEventListener('click', async event => {
  event.target.disabled = true; result.textContent = '';
  try {
    for (const id of Object.keys(VOICES)) for (const mode of ['chord', 'arp']) await render(id, mode);
    for (const id of ['felt', 'electric', 'musicbox', 'guitar', 'vibes', 'wurli', 'marimba', 'reverse', 'kalimba', 'harp']) await decay(id);
    for (const id of Object.keys(BASS_VOICES)) {
      for (const mode of ['root','change','disabled','muted','arp','panic']) await bassCheck(mode, id);
      await bassEnvelope(id);
    }
    for (const id of Object.keys(VOICES)) await rapidArp(id);
    for (const id of ['bass','flute','electric','clouds']) await pitchBendCheck(id);
    for (const midi of [36, 48, 60, 72, 84]) await harpTuning(midi);
    for (const kind of ['kick','snare','clap','hat','open']) await drumVoice(kind);
    await hatChoke();
    for (const pattern of Object.keys(RHYTHMS)) await drumCheck(pattern);
    for (const mode of ['disabled','muted','lanes-muted','panic','off']) await drumCheck('fourfloor',mode);
    const count = result.textContent.split('\n').filter(line => line.startsWith('PASS ')).length;
    result.textContent += `\n${count} audio checks passed.`;
  } catch (error) { result.textContent += `\nFAIL: ${error.stack}`; }
  finally { event.target.disabled = false; }
});
