import test from 'node:test';
import assert from 'node:assert/strict';
import { chord, bassNote, arpNotes, frequency, stepDuration, SCALES } from '../src/theory.js';

test('C major diatonic sevenths include dominant and half-diminished chords', () => {
  assert.deepEqual(Array.from({length:7},(_,i) => chord({},i).name), ['Cmaj7','Dm7','Em7','Fmaj7','G7','Am7','Bm7♭5']);
  assert.deepEqual(chord({},0).notes, [48,52,55,59]);
});
test('natural minor and transposition preserve scale harmony', () => {
  assert.deepEqual(Array.from({length:7},(_,i) => chord({key:9,scale:'minor'},i).name), ['Am7','Bm7♭5','Cmaj7','Dm7','Em7','Fmaj7','G7']);
  assert.deepEqual(chord({key:2},0).notes, [50,54,57,61]);
});
test('extensions, inversions, and high scale degrees stay sorted', () => {
  assert.deepEqual(chord({color:'triad',voicing:1},0).notes, [52,55,60]);
  assert.deepEqual(chord({color:'ninth',voicing:2},0).notes, [55,59,60,62,64]);
  assert.equal(chord({color:'ninth'},4).name, 'G9');
  for (const scale of ['major','minor']) for (let degree = 0; degree < 7; degree++) {
    const notes = chord({scale, voicing:2, color:'ninth'},degree).notes;
    assert.deepEqual(notes, [...notes].sort((a,b)=>a-b));
  }
});
test('arpeggio traversals extend octaves without repeated turnaround endpoints', () => {
  assert.deepEqual(arpNotes([48,52,55],2), [48,52,55,60,64,67]);
  assert.deepEqual(arpNotes([48,52,55],1,'down'), [55,52,48]);
  assert.deepEqual(arpNotes([48,52,55],1,'updown'), [48,52,55,52]);
});
test('swing preserves the total duration of each pair of steps', () => {
  for (const rate of [1,2,4,8,16,32]) assert.ok(Math.abs(stepDuration(84,rate,60,0)+stepDuration(84,rate,60,1)-120/84/rate)<1e-9);
  assert.equal(frequency(69),440);
});

test('fast arp rates preserve four-beat bars even at maximum swing', () => {
  for (const bpm of [40,84,180]) for (const rate of [8,16,32]) {
    const durations = Array.from({length:4 * rate}, (_, i) => stepDuration(bpm,rate,60,i));
    assert.ok(durations.every(duration => duration > 0));
    assert.ok(Math.abs(durations.reduce((a,b)=>a+b,0) - 240/bpm) < 1e-9);
  }
  assert.equal(stepDuration(84,4,0,0) / stepDuration(84,32,0,0),8);
});

test('bass follows the root independently of inversions and extensions in every key', () => {
  for (let key = 0; key < 12; key++) for (const scale of ['major','minor']) {
    for (let degree = 0; degree < 7; degree++) for (const voicing of [0,1,2]) {
      for (const color of ['triad','seventh','ninth']) {
        const settings = { key, scale, voicing, color };
        assert.equal(bassNote(settings, degree), 36 + (key + SCALES[scale][degree]) % 12);
      }
    }
  }
  assert.notEqual(chord({voicing:1},0).notes[0] % 12, bassNote({voicing:1},0) % 12);
});

test('deep bass is exactly one octave below low bass, including wrapped roots', () => {
  assert.equal(bassNote({key:11,bassOctave:2},1),37); // C-sharp 2, not C-sharp 3
  assert.equal(bassNote({key:11,bassOctave:1},1),25);
  assert.equal(bassNote({key:9,scale:'minor',bassOctave:1},0),33);
});
