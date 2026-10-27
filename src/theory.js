export const NOTES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
export const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };
export const ROMANS = { major: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'], minor: ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'] };
export const CHORD_COLORS = {
  triad: { label: 'Triad', steps: [0,2,4], description: 'Simple and grounded. Three notes.' },
  seventh: { label: 'Seventh', steps: [0,2,4,6], description: 'Warm harmony with a little tension.' },
  ninth: { label: 'Ninth', steps: [0,2,4,6,8], description: 'A seventh with an airy note on top.' },
  add9: { label: 'Add9', steps: [0,2,4,8], description: 'Open and dreamy, without the seventh.' },
  sus2: { label: 'Sus2', steps: [0,1,4], description: 'Airy and open. A second replaces the third.' },
  sus4: { label: 'Sus4', steps: [0,3,4], description: 'Floating tension. A fourth replaces the third.' },
  sixth: { label: 'Sixth / minor sixth', steps: [0,2,4,5], description: 'Warm and vintage. Try borrowed notes for a true minor sixth.' },
  sixnine: { label: '6/9', steps: [0,2,4,5,8], description: 'Mellow keys: a sixth and ninth, without a seventh.' },
  eleventh: { label: 'Eleventh', steps: [0,2,4,6,8,10], description: 'Lush, close harmony with a little crunch.' },
  thirteenth: { label: 'Thirteenth', steps: [0,2,4,6,8,10,12], description: 'A rich seven-note stack. Give it room to breathe.' },
  power: { label: 'Power / fifths', steps: [0,4], description: 'Root and fifth. Plenty of room for texture.' },
};
export function chord({ key = 0, scale = 'major', color = 'seventh', voicing = 0, borrowed = false, shift = false }, degree) {
  const intervals = SCALES[scale];
  const recipe = CHORD_COLORS[color] || CHORD_COLORS.seventh;
  const scaleNote = offset => {
    const index = degree + offset;
    return 48 + key + intervals[index % 7] + Math.floor(index / 7) * 12;
  };
  const rootMidi = scaleNote(0);
  const third = scaleNote(2) - rootMidi, fifth = scaleNote(4) - rootMidi;
  const plain = fifth === 6 ? 'dim' : third === 3 ? 'm' : '';
  const suspended = color === 'sus2' || color === 'sus4' || color === 'power';
  // Borrow only the color tones. The scale still determines major/minor quality
  // and the seventh. Suspended/power shapes use a perfect fifth when allowed.
  const standard = { 1:2, 3:5, 5:9, 8:14, 10:17, 12:21 };
  const tone = offset => borrowed && standard[offset] !== undefined ? rootMidi + standard[offset]
    : borrowed && suspended && offset === 4 ? rootMidi + 7 : scaleNote(offset);
  const notes = recipe.steps.map(tone);
  const distance = offset => tone(offset) - rootMidi;
  const nine = distance(8) === 13 ? '♭9' : '9';
  const six = distance(5) === 8 ? '♭6' : '6';
  const alteredFifth = distance(4) === 6 ? '(♭5)' : '';
  let suffix = plain;
  if (color === 'add9') suffix = plain + (nine === '9' ? 'add9' : '(add♭9)');
  else if (color === 'sus2') suffix = `sus${distance(1) === 1 ? '♭2' : '2'}${alteredFifth}`;
  else if (color === 'sus4') suffix = `sus${distance(3) === 6 ? '♯4' : '4'}${alteredFifth}`;
  else if (color === 'power') suffix = distance(4) === 6 ? 'dim(no3)' : '5';
  else if (color === 'sixth') suffix = plain + (six === '6' && fifth !== 6 ? '6' : `(add${six})`);
  else if (color === 'sixnine') suffix = plain + (six === '6' && nine === '9' && fifth !== 6 ? '6/9' : `(${six}/${nine})`);
  else if (color !== 'triad') {
    const extension = { ninth:'9', eleventh:'11', thirteenth:'13' }[color] || '7';
    suffix = (third === 3 ? 'm' : scaleNote(6) - rootMidi === 11 ? 'maj' : '') + extension;
    if (fifth === 6) suffix += '♭5';
    const alterations = [];
    if (recipe.steps.includes(8) && nine === '♭9') alterations.push('♭9');
    if (recipe.steps.includes(10) && distance(10) === 18) alterations.push('♯11');
    if (recipe.steps.includes(12) && distance(12) === 20) alterations.push('♭13');
    if (alterations.length) suffix += `(${alterations.join(',')})`;
  }
  // Choose the changed voice after inversion, so it cannot land on an existing
  // extension in the same octave (for example E4 moving onto F4 in a Cmaj11).
  const inversion = Math.min(voicing, notes.length - 1);
  for (let i = 0; i < inversion; i++) notes.push(notes.shift() + 12);
  notes.sort((a, b) => a - b);
  let shiftChange = null;
  if (shift) {
    const allowed = note => borrowed || intervals.includes(((note - key) % 12 + 12) % 12);
    // Prefer a flattened major seventh, then a suspension, a resolved suspension,
    // or a seventh-to-sixth move. Dense stacks get a single octave displacement.
    const candidates = [];
    if (recipe.steps.includes(6) && distance(6) === 11) candidates.push([tone(6), tone(6) - 1]);
    if (recipe.steps.includes(2)) candidates.push([tone(2), tone(3)]);
    if (color === 'sus2' || color === 'sus4') candidates.push([tone(color === 'sus2' ? 1 : 3), scaleNote(2)]);
    if (recipe.steps.includes(6)) candidates.push([tone(6), tone(5)]);
    if (color === 'power') candidates.push([tone(4), tone(3)]);
    const voicedCandidates = candidates.map(([from,to]) => {
      const index = recipe.steps.findIndex(offset => tone(offset) === from);
      const octave = index >= 0 && index < inversion ? 12 : 0;
      return [from + octave, to + octave];
    });
    const change = voicedCandidates.find(([from,to]) => from !== to && allowed(to) && !notes.includes(to))
      || [notes.at(-1), notes.at(-1) + 12];
    const index = notes.indexOf(change[0]);
    notes[index] = change[1];
    shiftChange = { from: change[0], to: change[1] };
    suffix += '↟';
  }
  const root = NOTES[rootMidi % 12];
  notes.sort((a, b) => a - b);
  return { root, rootMidi, suffix, name: root + suffix, notes, shiftChange, roman: ROMANS[scale][degree] };
}
// Keep bass in a fixed register and on the harmonic root, even for inversions.
export function bassNote(settings, degree) {
  return 12 * ((settings.bassOctave ?? 2) + 1) + chord(settings, degree).rootMidi % 12;
}
export function arpNotes(notes, octaves = 1, pattern = 'up') {
  const expanded = Array.from({ length: octaves }, (_, o) => notes.map(n => n + o * 12)).flat().sort((a, b) => a - b);
  if (pattern === 'down') return expanded.reverse();
  if (pattern === 'updown') return [...expanded, ...expanded.slice(1, -1).reverse()];
  return expanded;
}
export const frequency = midi => 440 * 2 ** ((midi - 69) / 12);
export function stepDuration(bpm, rate, swing, step) {
  return 60 / bpm / rate * (1 + (step % 2 === 0 ? 1 : -1) * swing / 100);
}

// Locate a bar in a repeating progression with independent slot lengths.
export function loopPosition(lengths, bar) {
  const total = lengths.reduce((sum, length) => sum + length, 0);
  let remaining = bar % total;
  for (let slot = 0; slot < lengths.length; slot++) {
    if (remaining < lengths[slot]) return { slot, barInSlot: remaining };
    remaining -= lengths[slot];
  }
}
