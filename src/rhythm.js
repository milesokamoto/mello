const lane = hits => Array.from({ length: 16 }, (_, step) => hits[step] ?? 0);
// Open hats share the Hats lane and toggle; a closed hat chokes a ringing open one.
export const LANES = ['kick', 'snare', 'clap', 'hat', 'open'];
export const RHYTHMS = {
  custom: { name: 'Custom', description: 'Click steps to edit. Hats cycle off → closed → open → off. Your pattern saves automatically.',
    kick: lane({}), snare: lane({}), clap: lane({}), hat: lane({}), open: lane({}) },
  backbeat: { name: 'Backbeat', description: 'Steady kick, eighth-note hats, snare and clap on two and four.',
    kick: lane({0:1,8:.9}), snare: lane({4:.8,12:1}), clap: lane({4:.35,12:.45}),
    hat: lane({0:.55,2:.35,4:.5,6:.35,8:.55,10:.35,12:.5}), open: lane({14:.45}) },
  fourfloor: { name: 'Four on the floor', description: 'A kick on every beat, open hats on the offbeats, and a clap backbeat.',
    kick: lane({0:1,4:.85,8:.95,12:.85}), snare: lane({4:.5,12:.6}), clap: lane({4:.8,12:.85}),
    hat: lane({0:.3,4:.3,8:.3,12:.3}), open: lane({2:.5,6:.5,10:.5,14:.55}) },
  halftime: { name: 'Half time', description: 'Roomy and slow. The snare and clap land on beat three.',
    kick: lane({0:1,6:.65,10:.8}), snare: lane({8:1}), clap: lane({8:.5}),
    hat: lane({0:.45,2:.3,4:.4,6:.3,8:.45,10:.3,12:.4,14:.3,15:.25}), open: lane({}) },
  broken: { name: 'Broken beat', description: 'Offbeat kicks, skipping hats, and a little ghost-note shuffle.',
    kick: lane({0:1,7:.8,10:.85}), snare: lane({4:.9,12:1,15:.3}), clap: lane({12:.4}),
    hat: lane({0:.45,3:.3,6:.4,8:.45,11:.3,14:.35}), open: lane({7:.35}) },
  dub: { name: 'Dub pocket', description: 'Sparse kicks, offbeat hats, a late snare, and a soft pickup.',
    kick: lane({0:.9,10:.75}), snare: lane({8:.85,14:.3}), clap: lane({8:.3}),
    hat: lane({2:.3,6:.3,10:.3,14:.3}), open: lane({}) },
  sparse: { name: 'Bare bones', description: 'Kick, snare, and a whisper of hats. Space for your pad.',
    kick: lane({0:.9}), snare: lane({8:.7}), clap: lane({}),
    hat: lane({4:.25,12:.25}), open: lane({}) },
};
// `enabled` holds the lane toggles ({ kick, snare, clap, hat }); missing toggles count as on.
export function rhythmHits(pattern, step, enabled = {}) {
  const rhythm = selectedRhythm(pattern, enabled.customRhythm);
  return LANES.filter(kind => enabled[kind === 'open' ? 'hat' : kind] !== false && rhythm[kind][step % 16] > 0)
    .map(kind => ({ kind, velocity: rhythm[kind][step % 16] }));
}

// Reject malformed stored patterns before they reach the audio scheduler.
export function normalizeRhythm(value) {
  const result = Object.fromEntries(LANES.map(kind => [kind, lane({})]));
  for (const kind of LANES) for (let step = 0; step < 16; step++) {
    const velocity = value?.[kind]?.[step];
    if (Number.isFinite(velocity) && velocity > 0) result[kind][step] = Math.min(1, velocity);
  }
  for (let step = 0; step < 16; step++) if (result.open[step]) result.hat[step] = 0;
  return result;
}
export function selectedRhythm(pattern, customRhythm) {
  return pattern === 'custom' ? { ...RHYTHMS.custom, ...customRhythm } : RHYTHMS[pattern] || RHYTHMS.backbeat;
}
export function editRhythm(rhythm, kind, step) {
  const result = normalizeRhythm(rhythm);
  if (!['kick', 'snare', 'clap', 'hat'].includes(kind) || !Number.isInteger(step) || step < 0 || step > 15) return result;
  if (kind === 'hat') {
    const closed = result.hat[step] > 0, open = result.open[step] > 0;
    result.hat[step] = !closed && !open ? .55 : 0;
    result.open[step] = closed ? .5 : 0;
  } else result[kind][step] = result[kind][step] > 0 ? 0 : .8;
  return result;
}
