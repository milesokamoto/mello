import { NOTES, CHORD_COLORS, chord, bassNote, arpNotes, stepDuration, loopPosition } from './theory.js';
import { TapeEngine } from './audio.js';
import { VOICES, BASS_VOICES } from './voices.js';
import { RHYTHMS, rhythmHits, normalizeRhythm, selectedRhythm, editRhythm } from './rhythm.js';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const defaults = { playMode: 'chords', noteOctave: 3, key: 0, scale: 'major', color: 'seventh', borrowed: false, voicing: 0, voice: 'strings', warmth: 58, wobble: 24, space: 38, swing: 0, volume: 65, tempo: 84, arp: false, pattern: 'up', rate: 2, octaves: 1, hold: true, degree: 0, bass: false, bassVoice: 'pad', bassLevel: 55, bassOctave: 2, drums: false, drumPattern: 'backbeat', customRhythm: normalizeRhythm(null), drumLevel: 65, kick: true, snare: true, clap: true, hat: true, loopBars: [1, 1, 1, 1], loop: [0, 5, 3, 4] };
let state = structuredClone(defaults);
try {
  const saved = JSON.parse(localStorage.getItem('mello-session-v1'));
  if (saved && typeof saved === 'object') {
    for (const key of Object.keys(defaults)) {
      const v = saved[key];
      if (typeof v === typeof defaults[key] && !['loop', 'loopBars', 'customRhythm'].includes(key)) state[key] = v;
    }
    state.customRhythm = normalizeRhythm(saved.customRhythm);
    if (Array.isArray(saved.loopBars) && saved.loopBars.length === 4 && saved.loopBars.every(n => [1,2].includes(n))) state.loopBars = saved.loopBars;
    if (Array.isArray(saved.loop) && saved.loop.length === 4 && saved.loop.every(n => n === null || Number.isInteger(n) && n >= 0 && n <= 6)) state.loop = saved.loop;
  }
} catch { /* Storage is optional, including in private browser sessions. */ }
const choices = { playMode: ['chords','notes'], noteOctave: [2,3,4], scale: ['major','minor'], color: Object.keys(CHORD_COLORS), voice: Object.keys(VOICES), pattern: ['up','down','updown','random'], rate: [1,2,4,8,16,32], octaves: [1,2,3], voicing: [0,1,2], bassOctave: [1,2], bassVoice: Object.keys(BASS_VOICES), drumPattern: Object.keys(RHYTHMS) };
for (const [key, options] of Object.entries(choices)) if (!options.includes(state[key])) state[key] = defaults[key];
const bounds = { key:[0,11], degree:[0,6], warmth:[0,100], wobble:[0,100], space:[0,100], swing:[0,60], volume:[0,100], tempo:[40,180], bassLevel:[0,100], drumLevel:[0,100] };
for (const [key,[min,max]] of Object.entries(bounds)) state[key] = Number.isFinite(state[key]) ? Math.round(Math.max(min,Math.min(max,state[key]))) : defaults[key];

const engine = new TapeEngine();
let loopPlaying = false, sounding = false, rhythmRunning = false, activeDegree = null;
let rhythmActivation = 0;
let pendingDegree = null, slotBar = 0;
let timer = null, nextStep = 0, step = 0, slot = -1, generation = 0, activation = 0;
let uiQueue = [];
const shortcuts = ['a','s','d','f','g','h','j'];
const CLOCK_RATE = 32; // Fixed ticks per beat keep transport phase independent of arp rate.
const DRUM_TOGGLES = ['kick', 'snare', 'clap', 'hat'];
const pressedKeys = new Set();
// Each note owns its voices and pending audio unlock, so releasing one never cuts the others.
const heldNotes = new Map();
const save = () => { try { localStorage.setItem('mello-session-v1', JSON.stringify(state)); } catch {} };
const tell = message => { $('#status').textContent = message; };
let shiftLatched = false, pitchBend = 0;
const shiftKeys = new Set();
const shiftActive = () => state.playMode === 'chords' && (shiftLatched || shiftKeys.size > 0);
const getChord = degree => chord({ ...state, shift: shiftActive() }, degree);
const isNotes = () => state.playMode === 'notes';
const singleNote = degree => getChord(degree).rootMidi + (state.noteOctave - 3) * 12;
const noteName = midi => `${NOTES[midi % 12]}${Math.floor(midi / 12) - 1}`;
const playableNotes = degree => isNotes() ? [singleNote(degree)] : getChord(degree).notes;
const playableName = degree => isNotes() ? noteName(singleNote(degree)) : getChord(degree).name;
const manualNotes = () => [...heldNotes.keys()].map(singleNote).sort((a, b) => a - b);
$('#drumPattern').innerHTML = Object.entries(RHYTHMS).map(([id, rhythm]) => `<option value="${id}">${rhythm.name}</option>`).join('');
$$('[data-drum-lane]').forEach(lane => { lane.innerHTML = Array.from({length: 16}, (_, i) => `<button type="button" data-drum="${lane.dataset.drumLane}" data-step="${i}" aria-pressed="false"></button>`).join(''); });
$('#color').innerHTML = Object.entries(CHORD_COLORS).map(([id, color]) => `<option value="${id}">${color.label}</option>`).join('');
$('#bassVoice').innerHTML = Object.entries(BASS_VOICES).map(([id, voice]) => `<option value="${id}">${voice.name}</option>`).join('');
$('#voice').innerHTML = [...new Set(Object.values(VOICES).map(v => v.family))].map(family => `<optgroup label="${family}">${Object.entries(VOICES).filter(([, v]) => v.family === family).map(([id, v]) => `<option value="${id}">${v.name}</option>`).join('')}</optgroup>`).join('');
$('#key').innerHTML = NOTES.map((n, i) => `<option value="${i}">${n}</option>`).join('');
$('#chord-pads').innerHTML = shortcuts.map((key, i) => `<button class="chord-pad" type="button" data-degree="${i}" aria-pressed="false"><span class="pad-led" aria-hidden="true"></span><span class="roman"></span><span class="name"></span><kbd aria-hidden="true">${key.toUpperCase()}</kbd></button>`).join('');
$('#loop-slots').innerHTML = [0,1,2,3].map(i => `<div class="loop-cell"><button class="loop-slot" type="button" data-slot="${i}"><span class="slot-number">0${i + 1}</span><span class="slot-name"></span></button><div class="seg seg-sm slot-length" role="group" aria-label="Loop slot ${i + 1} length" data-length-slot="${i}"><button type="button" data-bars="1" aria-label="1 bar">1</button><button type="button" data-bars="2" aria-label="2 bars">2</button></div></div>`).join('');

function render() {
  $('#rhythm-toggle').setAttribute('aria-pressed', rhythmRunning);
  $('#rhythm-toggle').setAttribute('aria-label', rhythmRunning ? 'Pause rhythm' : 'Play rhythm');
  $('#rhythm-status').textContent = rhythmRunning ? 'PLAYING' : 'READY';
  $('#rhythm-status').hidden = !state.drums;
  $('#drumPattern').value = state.drumPattern;
  $('#drumLevel').value = state.drumLevel;
  $('#drum-level-value').textContent = `${state.drumLevel}%`;
  $('#rhythm-description').textContent = RHYTHMS[state.drumPattern].description;
  for (const kind of DRUM_TOGGLES) $(`#${kind}-toggle`).setAttribute('aria-pressed', state[kind]);
  $$('[data-drum]').forEach(el => {
    const rhythm = selectedRhythm(state.drumPattern, state.customRhythm), kind = el.dataset.drum, step = Number(el.dataset.step);
    // The Hats row shows closed and open hats; open hats render as a ring.
    const open = kind === 'hat' ? rhythm.open[step] : 0, velocity = Math.max(rhythm[kind][step], open);
    el.classList.toggle('hit', velocity > 0);
    el.classList.toggle('muted', !state[kind]);
    el.setAttribute('aria-pressed', velocity > 0);
    el.setAttribute('aria-label', `${kind === 'hat' ? 'Hats' : kind}, step ${step + 1}: ${open > 0 ? 'open' : velocity > 0 ? (kind === 'hat' ? 'closed' : 'on') : 'off'}`);
    el.classList.toggle('ghost', velocity > 0 && velocity < .5);
    el.classList.toggle('open', open > 0);
  });
  $('#shift-toggle').disabled = isNotes();
  $('#shift-toggle').setAttribute('aria-pressed', shiftActive());
  const change = getChord(state.degree).shiftChange;
  $('#shift-description').textContent = isNotes() ? 'Chords mode only' : change ? `${noteName(change.from)} → ${noteName(change.to)}` : 'Hold ⇧ or tap to latch';
  $('#pitch-bend').value = pitchBend;
  $('#bend-value').textContent = `${pitchBend > 0 ? '+' : ''}${pitchBend.toFixed(1)} st`;
  $('#pitch-bend').setAttribute('aria-valuetext', `${pitchBend.toFixed(1)} semitones`);
  $$('[data-play-mode]').forEach(el => el.setAttribute('aria-pressed', el.dataset.playMode === state.playMode));
  $('#note-register').hidden = !isNotes();
  $('#color').disabled = $('#borrowed-toggle').disabled = isNotes();
  $('#borrowed-toggle').setAttribute('aria-pressed', state.borrowed);
  $('#color-description').textContent = isNotes() ? 'Colors apply in Chords mode. Notes mode plays individual scale notes.' : CHORD_COLORS[state.color].description;
  $('#harmony-guidance').textContent = state.borrowed && !isNotes() ? 'Color tones can step outside the scale.' : 'Every note stays in your selected scale.';
  const power = state.color === 'power';
  if (power && state.voicing === 2) state.voicing = 1;
  $$('#voicing button').forEach(el => { el.disabled = isNotes() || (power && el.dataset.value === '2'); });
  $$('[data-seg]').forEach(group => group.querySelectorAll('button[data-value]').forEach(el => el.setAttribute('aria-pressed', el.dataset.value === String(state[group.dataset.seg]))));
  $('#screen-label').textContent = isNotes() ? 'CURRENT NOTES' : shiftActive() ? 'CHORD VARIATION ↟' : 'CURRENT CHORD';
  $('#loop-caption').textContent = `${state.loopBars.reduce((sum, bars) => sum + bars, 0)} bars`;
  for (const key of ['voice','key','color','pattern','rate','warmth','wobble','space','swing','volume','tempo']) $(`#${key}`).value = state[key];
  for (const key of ['warmth','wobble','space']) {
    $(`#${key}-value`).textContent = state[key];
    $(`#${key}-knob`).style.setProperty('--rotation', `${-135 + state[key] * 2.7}deg`);
  }
  $('#swing-value').textContent = `${state.swing}%`;
  $('#bass-toggle').setAttribute('aria-pressed', state.bass);
  $('#bassLevel').value = state.bassLevel;
  $('#bass-level-value').textContent = `${state.bassLevel}%`;
  $('#bassVoice').value = state.bassVoice;
  $('#bass-description').textContent = BASS_VOICES[state.bassVoice].description;
  const bassMidi = bassNote(state, state.degree);
  $('#bass-note').textContent = loopPlaying && activeDegree === null ? 'REST' : `${NOTES[bassMidi % 12]}${Math.floor(bassMidi / 12) - 1}`;
  $('#bass-panel').classList.toggle('enabled', state.bass);
  $('#bass-note').classList.toggle('active', state.bass && sounding && activeDegree !== null);
  $('#bass-status').textContent = isNotes() ? 'Follows the last note.' : 'Follows the chord root.';
  $('#voice-description').textContent = VOICES[state.voice].description;
  $$('[data-octaves]').forEach(el => { const on = Number(el.dataset.octaves) === state.octaves; el.classList.toggle('selected', on); el.setAttribute('aria-pressed', on); });
  $('#arp-toggle').setAttribute('aria-pressed', state.arp);
  $('#hold-toggle').setAttribute('aria-pressed', state.hold);
  $$('.chord-pad').forEach((el, i) => {
    const c = getChord(i);
    el.querySelector('.roman').textContent = isNotes() ? String(i + 1).padStart(2, '0') : c.roman;
    el.classList.toggle('long-name', !isNotes() && c.suffix.length > 6);
    el.querySelector('.name').innerHTML = `${c.root}<small>${isNotes() ? Math.floor(singleNote(i) / 12) - 1 : c.suffix}</small>`;
    const selected = isNotes() && !loopPlaying ? heldNotes.has(i) : i === state.degree;
    el.classList.toggle('selected', selected);
    el.classList.toggle('playing', isNotes() && !loopPlaying ? heldNotes.has(i) : i === activeDegree && sounding);
    el.setAttribute('aria-pressed', selected);
    el.setAttribute('aria-label', `${playableName(i)}, degree ${i + 1}, keyboard ${shortcuts[i].toUpperCase()}`);
  });
  $$('.loop-slot').forEach((el, i) => {
    const name = state.loop[i] === null ? '+' : playableName(state.loop[i]);
    el.querySelector('.slot-name').textContent = name;
    el.querySelector('.slot-number').textContent = loopPlaying && slot === i ? `${slotBar + 1}/${state.loopBars[i]}` : `0${i + 1}`;
    $$(`[data-length-slot="${i}"] button`).forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.bars) === state.loopBars[i]));
    el.classList.toggle('current', loopPlaying && slot === i);
    el.setAttribute('aria-label', `Loop slot ${i + 1}: ${name}, ${state.loopBars[i]} ${state.loopBars[i] === 1 ? 'bar' : 'bars'}. Click to assign ${playableName(state.degree)}`);
  });
  const c = getChord(state.degree);
  $('#chord-display').classList.toggle('long-name', !isNotes() && c.suffix.length > 6);
  $('#chord-display').innerHTML = `${c.root}<span>${isNotes() ? Math.floor(singleNote(state.degree) / 12) - 1 : c.suffix}</span>`;
  $('#note-display').textContent = isNotes() ? (heldNotes.size && !loopPlaying ? manualNotes() : playableNotes(state.degree)).map(noteName).join(' · ') : c.notes.map(n => NOTES[n % 12]).join(' · ');
  $('#screen-degree').textContent = c.roman;
  $('#voice-display').textContent = isNotes() ? 'FREE PLAY' : ['ROOT POSITION','1ST INVERSION','2ND INVERSION'][state.voicing];
  $('#play-label').textContent = loopPlaying ? 'Pause loop' : 'Play loop';
  $('#play-icon').textContent = loopPlaying ? 'Ⅱ' : '▶';
  $('#play').setAttribute('aria-pressed', loopPlaying);
  $('.instrument').classList.toggle('sounding', sounding || rhythmRunning);
  $('#power-led').classList.toggle('on', sounding || rhythmRunning);
}

async function wake() {
  try { await engine.start(state); return true; }
  catch (error) { tell(`Couldn't start audio: ${error.message}`); return false; }
}
function clearClock() {
  generation++; clearInterval(timer); timer = null; uiQueue = []; step = 0; slot = -1; slotBar = 0;
  $$('.beat-dots i, .arp-visual i').forEach(el => el.classList.remove('active'));
  $$('[data-drum]').forEach(el => el.classList.remove('current'));
}
function stopAll(message = 'Stopped.') {
  shiftLatched = false; shiftKeys.clear(); pitchBend = 0;
  rhythmActivation++; rhythmRunning = false;
  activation++; pendingDegree = null; heldNotes.clear(); clearClock(); engine.panic(); loopPlaying = false; sounding = false; activeDegree = null; pressedKeys.clear(); render(); tell(message);
}
function stopMelody(message = 'Ready for your next chord.') {
  activation++; pendingDegree = null; heldNotes.clear(); pressedKeys.clear();
  engine.releaseAll(); sounding = false; activeDegree = null;
  if (!rhythmRunning) clearClock();
  render(); tell(message);
}
function playChord(degree, when = engine.context.currentTime) {
  const voices = engine.play(playableNotes(degree), when);
  if (!isNotes()) voices.forEach(voice => { voice.harmonyDegree = degree; });
  return voices;
}
function changeShift(mutate) {
  const before = Array.from({ length: 7 }, (_, degree) => getChord(degree));
  const wasActive = shiftActive();
  mutate();
  if (wasActive !== shiftActive() && engine.context) {
    const now = engine.context.currentTime;
    // Replace only the altered voice, including future chords in the lookahead.
    // Keep the other envelopes, bass, arp index, and loop position intact.
    for (const voice of [...engine.voices]) {
      if (voice.harmonyDegree === undefined || voice.releaseAt <= now) continue;
      const degree = voice.harmonyDegree, oldNotes = before[degree].notes, newNotes = getChord(degree).notes;
      const removed = oldNotes.find(note => !newNotes.includes(note));
      const added = newNotes.find(note => !oldNotes.includes(note));
      if (voice.midi !== removed || added === undefined) continue;
      const when = Math.max(now, voice.when), end = voice.releaseAt;
      engine.release(voice, when, .04);
      const [replacement] = engine.play([added], when);
      replacement.harmonyDegree = degree;
      if (Number.isFinite(end)) engine.release(replacement, end);
    }
  }
  render();
}
function setBend(value) {
  pitchBend = Number.isFinite(value) ? Math.max(-5, Math.min(5, value)) : 0;
  engine.setPitchBend(pitchBend);
  $('#pitch-bend').value = pitchBend;
  $('#bend-value').textContent = `${pitchBend > 0 ? '+' : ''}${pitchBend.toFixed(1)} st`;
  $('#pitch-bend').setAttribute('aria-valuetext', `${pitchBend.toFixed(1)} semitones`);
}
function resetGestures() {
  setBend(0);
  changeShift(() => shiftKeys.clear());
}
function startClock() {
  engine.releaseDrums(); clearClock(); nextStep = engine.context.currentTime + 0.035;
  timer = setInterval(schedule, 25); schedule();
}
function schedule() {
  if (!engine.context || engine.context.state !== 'running') return;
  // Avoid a burst of backlogged notes after the browser throttles a background tab.
  if (nextStep < engine.context.currentTime - 0.2) nextStep = engine.context.currentTime + 0.025;
  // A common straight grid keeps drums, slow/fast arps, and four-beat bars aligned.
  // Swing delays alternate notes within each lane, without changing bar length.
  const arpRate = Number(state.rate), rate = CLOCK_RATE, stepsPerBar = 4 * rate;
  while (nextStep < engine.context.currentTime + 0.1) {
    const index = step, time = nextStep, beat = 60 / state.tempo;
    const position = loopPosition(state.loopBars, Math.floor(index / stepsPerBar));
    const currentSlot = position.slot, slotStart = index % stepsPerBar === 0 && position.barInSlot === 0;
    const degree = loopPlaying ? state.loop[currentSlot] : activeDegree;
    if (loopPlaying && slotStart) {
      engine.releaseAll(time);
      if (!state.arp && degree !== null) playChord(degree, time);
      if (degree !== null) engine.playBass(bassNote(state, degree), time);
      else engine.releaseBass(time);
    }
    const arpIndex = index % (rate / arpRate) === 0 ? index / (rate / arpRate) : null;
    if (state.arp && degree !== null && arpIndex !== null) {
      const notes = arpNotes(isNotes() && !loopPlaying ? manualNotes() : playableNotes(degree), state.octaves, state.pattern);
      if (notes.length) {
        const noteIndex = state.pattern === 'random' ? Math.floor(Math.random() * notes.length) : arpIndex % notes.length;
        const swingDelay = arpIndex % 2 ? beat / arpRate * state.swing / 100 : 0;
        engine.play([notes[noteIndex]], time + swingDelay, stepDuration(state.tempo, arpRate, state.swing, arpIndex) * .72);
      }
    }
    const drumStep = index % (rate / 4) === 0 ? index / (rate / 4) % 16 : null;
    if (rhythmRunning && drumStep !== null) {
      const swingDelay = drumStep % 2 ? beat / 4 * state.swing / 100 : 0;
      for (const hit of rhythmHits(state.drumPattern, drumStep, state)) engine.playDrum(hit.kind, time + swingDelay, hit.velocity);
    }
    uiQueue.push({ time, index, currentSlot, degree, generation, rate, stepsPerBar, arpIndex, drumStep, slotStart, barInSlot: position.barInSlot });
    nextStep += beat / rate; step++;
  }
}

function animate() {
  if (engine.context) {
    while (uiQueue.length && uiQueue[0].time <= engine.context.currentTime) {
      const item = uiQueue.shift();
      if (item.generation !== generation) continue;
      if (loopPlaying && item.index % item.stepsPerBar === 0) {
        slot = item.currentSlot; slotBar = item.barInSlot; activeDegree = item.degree;
        if (item.degree !== null) state.degree = item.degree;
        render();
      }
      $$('.beat-dots i').forEach((el, i) => el.classList.toggle('active', i === Math.floor(item.index / item.rate) % 4));
      if (item.arpIndex !== null) $$('.arp-visual i').forEach((el, i) => el.classList.toggle('active', state.arp && item.degree !== null && i === item.arpIndex % 8));
      if (item.drumStep !== null) $$('[data-drum]').forEach(el => el.classList.toggle('current', rhythmRunning && Number(el.dataset.step) === item.drumStep));
    }
  }
  requestAnimationFrame(animate);
}
function refreshNoteState() {
  activeDegree = [...heldNotes.keys()].at(-1) ?? null;
  sounding = heldNotes.size > 0;
  if (activeDegree !== null) state.degree = activeDegree;
}
function releaseSingleNote(degree) {
  const entry = heldNotes.get(degree);
  if (!entry) return;
  heldNotes.delete(degree);
  entry.voices.forEach(voice => engine.release(voice));
  refreshNoteState();
  if (!sounding) { if (!rhythmRunning) clearClock(); if (engine.context) engine.releaseAll(); }
  syncBass();
  tell(sounding ? 'Your other notes are still held.' : 'Ready for your next note.');
}
async function playSingleNote(degree) {
  activation++; // A new manual note cancels a pending transport start, not other notes.
  if (loopPlaying) { loopPlaying = false; stopMelody(); }
  if (heldNotes.has(degree)) {
    if (state.hold) releaseSingleNote(degree);
    return;
  }
  const entry = { voices: [] };
  heldNotes.set(degree, entry);
  const ready = await wake();
  if (heldNotes.get(degree) !== entry) return;
  if (!ready) { heldNotes.delete(degree); refreshNoteState(); render(); return; }
  refreshNoteState();
  rhythmRunning = state.drums;
  if (!state.arp) entry.voices = engine.play([singleNote(degree)]);
  if ((state.arp || rhythmRunning) && !timer) startClock();
  syncBass();
  tell(state.hold ? 'Tap a held note again to release it.' : 'Hold several keys together.');
}
async function playDegree(degree) {
  if (isNotes()) { await playSingleNote(degree); return; }
  const token = ++activation;
  pendingDegree = degree;
  if (!(await wake()) || token !== activation) return;
  pendingDegree = null;
  if (!rhythmRunning) clearClock();
  engine.releaseAll(); loopPlaying = false; activeDegree = degree; state.degree = degree; sounding = true; rhythmRunning = state.drums;
  if (!state.arp) playChord(degree);
  engine.playBass(bassNote(state, degree));
  if ((state.arp || rhythmRunning) && !timer) startClock();
  render(); save(); tell(`${getChord(degree).name}. Tap a loop slot to add it.`);
}
function releaseDegree(degree) {
  if (isNotes()) { if (!state.hold && !loopPlaying) releaseSingleNote(degree); return; }
  if (!state.hold && (pendingDegree === degree || (!loopPlaying && activeDegree === degree))) stopMelody('Ready for your next chord.');
}
function retune() {
  if (state.color === 'power' && state.voicing === 2) state.voicing = 1;
  engine.update(state);
  if (sounding) {
    engine.releaseAll();
    if (state.arp || loopPlaying) {
      startClock();
      if (!loopPlaying && activeDegree !== null) engine.playBass(bassNote(state, activeDegree));
    }
    else if (activeDegree !== null) {
      if (isNotes()) for (const [degree, entry] of heldNotes) entry.voices = engine.play([singleNote(degree)]);
      else playChord(activeDegree);
      engine.playBass(bassNote(state, activeDegree));
    }
  }
  if (rhythmRunning && !timer) startClock();
  render(); save();
}

// Change the bass independently, preserving the melody and the transport phase.
function syncBass() {
  engine.update(state);
  if (engine.context) {
    const now = engine.context.currentTime;
    engine.releaseBass(now);
    if (state.bass && sounding) {
      if (activeDegree !== null) engine.playBass(bassNote(state, activeDegree), now);
      // Rebuild any bass change already inside the clock's lookahead window.
      for (const item of uiQueue) {
        if (loopPlaying && item.time > now && item.generation === generation && item.slotStart) {
          if (item.degree !== null) engine.playBass(bassNote(state, item.degree), item.time);
          else engine.releaseBass(item.time);
        }
      }
    }
  }
  render(); save();
}
$$('[data-play-mode]').forEach(el => el.addEventListener('click', () => {
  if (state.playMode === el.dataset.playMode) return;
  stopAll(); state.playMode = el.dataset.playMode; render(); save();
  tell(isNotes() ? 'Notes mode.' : 'Chords mode.');
}));
$('#shift-toggle').addEventListener('click', () => changeShift(() => { shiftLatched = !shiftLatched; }));
const bendControl = $('#pitch-bend');
bendControl.addEventListener('input', event => setBend(Number(event.target.value)));
bendControl.addEventListener('pointerdown', event => { if (event.button === 0) bendControl.setPointerCapture(event.pointerId); });
for (const event of ['pointerup','pointercancel','lostpointercapture','blur']) bendControl.addEventListener(event, () => setBend(0));
bendControl.addEventListener('keyup', event => { if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(event.key)) setBend(0); });
bendControl.addEventListener('dblclick', () => setBend(0));
$('#borrowed-toggle').addEventListener('click', () => { state.borrowed = !state.borrowed; retune(); });
$('#bass-toggle').addEventListener('click', () => { state.bass = !state.bass; syncBass(); });
// Segmented button groups replace short dropdowns; each value maps to the old change handler.
const segHandlers = {
  scale: value => { state.scale = value; retune(); },
  voicing: value => { state.voicing = Number(value); retune(); },
  noteOctave: value => { state.noteOctave = Number(value); retune(); },
  bassOctave: value => { state.bassOctave = Number(value); syncBass(); }
};
$$('[data-seg]').forEach(group => group.addEventListener('click', event => {
  const button = event.target.closest('button[data-value]');
  if (!button || button.disabled || String(state[group.dataset.seg]) === button.dataset.value) return;
  segHandlers[group.dataset.seg](button.dataset.value);
}));
$('#bassVoice').addEventListener('change', event => { state.bassVoice = event.target.value; syncBass(); });

$('#rhythm-toggle').addEventListener('click', async () => {
  const token = ++rhythmActivation;
  if (rhythmRunning) {
    rhythmRunning = state.drums = false; engine.update(state); engine.releaseDrums();
    if (!loopPlaying && !(state.arp && sounding)) clearClock();
    $$('[data-drum]').forEach(el => el.classList.remove('current'));
    render(); save(); return;
  }
  if (!(await wake()) || token !== rhythmActivation) return;
  rhythmRunning = state.drums = true; engine.update(state);
  if (!timer) startClock();
  render(); save(); tell('Rhythm on.');
});
$$('[data-drum-lane]').forEach(lane => lane.addEventListener('click', event => {
  const button = event.target.closest('button[data-step]');
  if (!button) return;
  state.customRhythm = editRhythm(selectedRhythm(state.drumPattern, state.customRhythm), lane.dataset.drumLane, Number(button.dataset.step));
  state.drumPattern = 'custom';
  render(); save();
}));
$('#drumPattern').addEventListener('change', event => {
  state.drumPattern = event.target.value; engine.releaseDrums(); render(); save();
});
for (const kind of DRUM_TOGGLES) $(`#${kind}-toggle`).addEventListener('click', () => {
  state[kind] = !state[kind]; engine.releaseDrums(); render(); save();
});

for (const id of ['voice','key','color']) {
  $(`#${id}`).addEventListener('change', event => { state[id] = id === 'key' ? Number(event.target.value) : event.target.value; retune(); });
}
function updateArp() { engine.update(state); render(); save(); }
for (const id of ['pattern','rate']) {
  $(`#${id}`).addEventListener('change', event => { state[id] = id === 'rate' ? Number(event.target.value) : event.target.value; updateArp(); });
}
for (const id of ['warmth','wobble','space','swing','volume','bassLevel','drumLevel']) {
  $(`#${id}`).addEventListener('input', event => { state[id] = Number(event.target.value); engine.update(state); render(); save(); });
}
function setTempo(value) { state.tempo = Math.max(40, Math.min(180, Math.round(Number(value) || defaults.tempo))); render(); save(); }
$('#tempo').addEventListener('change', e => setTempo(e.target.value));
$('#tempo-down').addEventListener('click', () => setTempo(state.tempo - 1));
$('#tempo-up').addEventListener('click', () => setTempo(state.tempo + 1));
for (const [id, offset] of [['previous-voice', -1], ['next-voice', 1]]) {
  $(`#${id}`).addEventListener('click', () => {
    const ids = Object.keys(VOICES);
    state.voice = ids[(ids.indexOf(state.voice) + offset + ids.length) % ids.length];
    retune();
  });
}
$$('[data-octaves]').forEach(el => el.addEventListener('click', () => { state.octaves = Number(el.dataset.octaves); updateArp(); }));
$('#arp-toggle').addEventListener('click', () => {
  state.arp = !state.arp;
  engine.update(state);
  if (engine.context && sounding) {
    // Finish the queued lookahead, then switch only the melody at the next tick.
    const when = timer ? nextStep : engine.context.currentTime;
    for (const voice of engine.voices) if (!voice.layer) engine.release(voice, when, .025);
    const position = loopPosition(state.loopBars, Math.floor(step / (4 * CLOCK_RATE)));
    const degree = loopPlaying ? state.loop[position.slot] : activeDegree;
    const slotStart = loopPlaying && step % (4 * CLOCK_RATE) === 0 && position.barInSlot === 0;
    if (!state.arp && !slotStart && degree !== null) {
      if (isNotes() && !loopPlaying) for (const [note, entry] of heldNotes) entry.voices = engine.play([singleNote(note)], when);
      else playChord(degree, when);
    }
    if (state.arp && !timer) startClock();
  }
  if (!state.arp && !loopPlaying && !rhythmRunning && timer) clearClock();
  render(); save();
});
$('#hold-toggle').addEventListener('click', () => { state.hold = !state.hold; if (!state.hold && !loopPlaying) stopMelody('Hold off. Press and hold a pad to play.'); render(); save(); });
$$('.chord-pad').forEach(el => {
  const degree = Number(el.dataset.degree);
  let handledPress = false;
  el.addEventListener('pointerdown', e => { if (e.button !== 0) return; handledPress = true; el.setPointerCapture(e.pointerId); playDegree(degree); });
  el.addEventListener('pointerup', () => releaseDegree(degree));
  el.addEventListener('pointercancel', () => releaseDegree(degree));
  el.addEventListener('lostpointercapture', () => releaseDegree(degree));
  el.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); e.stopPropagation(); handledPress = true; playDegree(degree); } });
  el.addEventListener('keyup', e => { if (e.key === 'Enter' || e.key === ' ') releaseDegree(degree); });
  el.addEventListener('click', e => {
    // Some browsers report detail=0 even after a pointer press. Do not retrigger
    // a chord that pointerup just released. Click-only assistive actions still work.
    if (handledPress) { handledPress = false; return; }
    if (e.detail === 0) {
      playDegree(degree);
      const token = activation;
      if (!state.hold) setTimeout(() => { if (token === activation) releaseDegree(degree); }, 300);
    }
  });
});
$$('.loop-slot').forEach(el => el.addEventListener('click', () => {
  const i = Number(el.dataset.slot); state.loop[i] = state.degree;
  if (loopPlaying) retune(); else { render(); save(); }
  tell(`${playableName(state.degree)} added to slot ${i + 1}.`);
}));
$$('.slot-length').forEach(el => el.addEventListener('click', event => {
  const button = event.target.closest('button[data-bars]');
  const i = Number(el.dataset.lengthSlot);
  if (!button || state.loopBars[i] === Number(button.dataset.bars)) return;
  state.loopBars[i] = Number(button.dataset.bars);
  if (loopPlaying) retune(); else { render(); save(); }
  tell(`Slot ${i + 1}: ${state.loopBars[i]} ${state.loopBars[i] === 1 ? 'bar' : 'bars'}.${loopPlaying ? ' Loop restarted with the new lengths.' : ''}`);
}));
$('#clear-loop').addEventListener('click', () => { stopAll(); state.loop = [null,null,null,null]; state.loopBars = [1,1,1,1]; render(); save(); tell('Loop cleared.'); });
$('#play').addEventListener('click', async () => {
  if (loopPlaying) { stopAll('Loop stopped.'); return; }
  if (state.loop.every(n => n === null) && !state.drums) { tell('Loop is empty. Pick a pad, then tap a slot.'); return; }
  const token = ++activation;
  if (!(await wake()) || token !== activation) return;
  heldNotes.clear(); pendingDegree = null; engine.releaseAll(); loopPlaying = true; sounding = true; rhythmRunning = state.drums; activeDegree = null; startClock(); render(); tell('Loop playing.');
});
$('#stop').addEventListener('click', () => stopAll());
$('#reset').addEventListener('click', () => { stopAll(); state = structuredClone(defaults); engine.update(state); render(); save(); tell('Session reset.'); });
$('#help').addEventListener('click', () => $('#help-dialog').showModal());
$('#close-help').addEventListener('click', () => $('#help-dialog').close());
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { stopAll(); return; }
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || $('#help-dialog').open) return;
  if (e.key === 'Shift' && !isNotes()) { changeShift(() => shiftKeys.add(e.code)); return; }
  const degree = shortcuts.indexOf(e.key.toLowerCase());
  if (degree !== -1) { e.preventDefault(); pressedKeys.add(e.key.toLowerCase()); playDegree(degree); }
  if (e.code === 'Space' && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('#play').click(); }
});
document.addEventListener('keyup', e => {
  if (e.key === 'Shift') changeShift(() => shiftKeys.delete(e.code));
  const key = e.key.toLowerCase();
  if (pressedKeys.delete(key)) releaseDegree(shortcuts.indexOf(key));
});
window.addEventListener('blur', () => { resetGestures(); if (!state.hold && !loopPlaying) stopMelody(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && (sounding || rhythmRunning)) stopAll('Paused while the tab was hidden.'); });
window.addEventListener('pagehide', () => { engine.panic(); });
render(); animate();
