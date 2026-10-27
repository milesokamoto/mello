import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNINGS, CHORDS, SCALES, chordTones, findVoicings, pc } from '../src/learn-theory.js';

test('scale and chord formulas produce expected pitch classes', () => {
  assert.deepEqual(SCALES.major.map(n => pc(n)), [0,2,4,5,7,9,11]);
  assert.deepEqual(chordTones(9, 'min7'), [9,0,4,7]);
  assert.deepEqual(chordTones(7, 'seventh'), [7,11,2,5]);
});
test('generated voicings contain their chord tones and root in the bass', () => {
  for (const tunings of Object.values(TUNINGS)) for (const tuning of Object.values(tunings)) {
    for (let root=0; root<12; root++) for (const type of Object.keys(CHORDS)) {
      for (const shape of findVoicings(tuning.notes,root,type)) {
        const pitches=shape.flatMap((f,i)=>f<0?[]:[pc(tuning.notes[i]+f)]);
        assert.equal(pitches[0],root);
        assert.ok(chordTones(root,type).every(t=>pitches.includes(t)));
        assert.ok(pitches.every(t=>chordTones(root,type).includes(t)));
      }
    }
  }
  assert.ok(findVoicings(TUNINGS.guitar.standard.notes,0,'major').length);
});
