import { NOTES } from './theory.js';
export const TUNINGS = {
  guitar: { standard: { label:'Standard · E A D G B E', notes:[40,45,50,55,59,64] }, dropd: { label:'Drop D · D A D G B E', notes:[38,45,50,55,59,64] }, dadgad: { label:'DADGAD · D A D G A D', notes:[38,45,50,55,57,62] }, openg: { label:'Open G · D G D G B D', notes:[38,43,50,55,59,62] } },
  mandolin: { standard: { label:'Standard · G D A E', notes:[55,62,69,76] }, cross: { label:'Cross tuning · G D G D', notes:[55,62,67,74] } }
};
export const SCALES = { major:[0,2,4,5,7,9,11], minor:[0,2,3,5,7,8,10], majorPentatonic:[0,2,4,7,9], minorPentatonic:[0,3,5,7,10], blues:[0,3,5,6,7,10] };
export const CHORDS = { major:{label:'Major', intervals:[0,4,7], formula:'1 · 3 · 5'}, minor:{label:'Minor', intervals:[0,3,7], formula:'1 · ♭3 · 5'}, dim:{label:'Diminished', intervals:[0,3,6], formula:'1 · ♭3 · ♭5'}, aug:{label:'Augmented', intervals:[0,4,8], formula:'1 · 3 · ♯5'}, sus2:{label:'Sus2', intervals:[0,2,7], formula:'1 · 2 · 5'}, sus4:{label:'Sus4', intervals:[0,5,7], formula:'1 · 4 · 5'}, seventh:{label:'Dominant 7', intervals:[0,4,7,10], formula:'1 · 3 · 5 · ♭7'}, maj7:{label:'Major 7', intervals:[0,4,7,11], formula:'1 · 3 · 5 · 7'}, min7:{label:'Minor 7', intervals:[0,3,7,10], formula:'1 · ♭3 · 5 · ♭7'} };
export const pc = n => ((n % 12) + 12) % 12;
export const name = n => NOTES[pc(n)];
export function chordTones(root, type) { return CHORDS[type].intervals.map(n => pc(root+n)); }
// Enumerate compact voicings in the first five frets. A shape must contain every chord tone.
export function findVoicings(tuning, root, type, limit=8) {
  const tones = chordTones(root,type), candidates = tuning.map(open => [-1,...Array.from({length:5},(_,f)=>f).filter(f=>tones.includes(pc(open+f)))]), found=[];
  function walk(shape) {
    if (shape.length < tuning.length) { for (const fret of candidates[shape.length]) walk([...shape,fret]); return; }
    const sounded=shape.map((f,i)=>f<0?null:pc(tuning[i]+f)).filter(n=>n!==null);
    if (sounded.length < tones.length || !tones.every(t=>sounded.includes(t))) return;
    const fretted=shape.filter(f=>f>0); if (fretted.length && Math.max(...fretted)-Math.min(...fretted)>3) return;
    const first=shape.findIndex(f=>f>=0); if (sounded[0]!==root || shape.slice(first).includes(-1)) return;
    found.push(shape);
  }
  walk([]);
  return found.sort((a,b)=>a.filter(x=>x<0).length-b.filter(x=>x<0).length || Math.max(...a)-Math.max(...b) || a.reduce((s,n)=>s+Math.max(n,0),0)-b.reduce((s,n)=>s+Math.max(n,0),0)).slice(0,limit);
}
