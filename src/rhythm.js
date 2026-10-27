const lane = hits => Array.from({ length: 16 }, (_, step) => hits[step] ?? 0);
export const RHYTHMS = {
  backbeat: { name: 'Backbeat', description: 'Steady kick. Snare on two and four.', kick: lane({0:1,8:.9}), snare: lane({4:.8,12:1}) },
  fourfloor: { name: 'Four on the floor', description: 'A kick on every beat, with a crisp backbeat.', kick: lane({0:1,4:.85,8:.95,12:.85}), snare: lane({4:.75,12:.85}) },
  halftime: { name: 'Half time', description: 'Roomy and slow. The snare lands on beat three.', kick: lane({0:1,6:.65,10:.8}), snare: lane({8:1}) },
  broken: { name: 'Broken beat', description: 'Offbeat kicks and a little ghost-note shuffle.', kick: lane({0:1,7:.8,10:.85}), snare: lane({4:.9,12:1,15:.3}) },
  dub: { name: 'Dub pocket', description: 'Sparse kicks, a late snare, and a soft pickup.', kick: lane({0:.9,10:.75}), snare: lane({8:.85,14:.3}) },
  sparse: { name: 'Bare bones', description: 'Just a kick and snare. Space for your pad.', kick: lane({0:.9}), snare: lane({8:.7}) },
};
export function rhythmHits(pattern, step, kick = true, snare = true) {
  const rhythm = RHYTHMS[pattern] || RHYTHMS.backbeat;
  return ['kick', 'snare'].filter(kind => (kind === 'kick' ? kick : snare) && rhythm[kind][step % 16] > 0)
    .map(kind => ({ kind, velocity: rhythm[kind][step % 16] }));
}
