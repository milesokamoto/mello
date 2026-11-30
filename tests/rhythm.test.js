import test from 'node:test';
import assert from 'node:assert/strict';
import { RHYTHMS, LANES, rhythmHits, editRhythm, normalizeRhythm } from '../src/rhythm.js';

test('every pattern defines all five lanes with sixteen steps', () => {
  for (const [id, rhythm] of Object.entries(RHYTHMS)) for (const lane of LANES) {
    assert.equal(rhythm[lane].length, 16, `${id}/${lane}`);
    assert.ok(rhythm[lane].every(v => v >= 0 && v <= 1), `${id}/${lane} velocity range`);
  }
});

test('open and closed hats never land on the same step', () => {
  for (const [id, rhythm] of Object.entries(RHYTHMS))
    for (let step = 0; step < 16; step++) assert.ok(!(rhythm.hat[step] > 0 && rhythm.open[step] > 0), `${id} step ${step}`);
});

test('lane toggles silence a lane; the Hats toggle covers open hats too', () => {
  assert.deepEqual(rhythmHits('fourfloor', 2, { hat: false }), []);
  assert.deepEqual(rhythmHits('fourfloor', 2).map(h => h.kind), ['open']);
  assert.deepEqual(rhythmHits('backbeat', 4, { kick: false, snare: false, clap: false, hat: false }), []);
  assert.deepEqual(rhythmHits('backbeat', 0).map(h => h.kind), ['kick', 'hat']);
});

test('custom edits copy presets without changing preset velocities', () => {
  const before = structuredClone(RHYTHMS.backbeat);
  const custom = editRhythm(RHYTHMS.backbeat, 'kick', 1);
  assert.equal(custom.kick[1], .8);
  assert.equal(custom.kick[0], before.kick[0]);
  assert.deepEqual(RHYTHMS.backbeat, before);
  assert.equal(editRhythm(custom, 'kick', 1).kick[1], 0);
  assert.deepEqual(rhythmHits('custom', 1, {customRhythm: custom}), [{kind:'kick', velocity:.8}]);
  assert.deepEqual(rhythmHits('custom', 1, {customRhythm: custom, kick:false}), []);
});

test('custom hats cycle off, closed, open, off with no overlapping hats', () => {
  let custom = normalizeRhythm(null);
  for (const [closed, open] of [[.55,0],[0,.5],[0,0]]) {
    custom = editRhythm(custom, 'hat', 3);
    assert.equal(custom.hat[3], closed);
    assert.equal(custom.open[3], open);
  }
});

test('saved custom patterns round-trip and malformed values become safe velocities', () => {
  const custom = editRhythm(RHYTHMS.fourfloor, 'clap', 0);
  assert.deepEqual(normalizeRhythm(JSON.parse(JSON.stringify(custom))), custom);
  const clean = normalizeRhythm({kick:[NaN,-1,Infinity,2,'1'],hat:[1],open:[.4]});
  assert.deepEqual(clean.kick.slice(0,5), [0,0,0,1,0]);
  assert.equal(clean.hat[0],0); assert.equal(clean.open[0],.4);
  assert.deepEqual(normalizeRhythm(null), normalizeRhythm([]));
});
