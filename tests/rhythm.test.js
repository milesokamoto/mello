import test from 'node:test';
import assert from 'node:assert/strict';
import { RHYTHMS, LANES, rhythmHits } from '../src/rhythm.js';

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
