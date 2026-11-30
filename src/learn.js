import { NOTES, frequency } from './theory.js';
import { TUNINGS, SCALES, CHORDS, pc, name, chordTones, findVoicings } from './learn-theory.js';
const $ = s => document.querySelector(s);
const lessons = [
 ['01','Notes & semitones','Music uses 12 pitch classes. A semitone is one fret or the next piano key; the same note returns after 12 semitones.','Show all notes and find C in more than one place.'],
 ['02','Intervals','An interval is the distance between two notes. Count semitones: minor third = 3, major third = 4, perfect fifth = 7.','From C, find E♭, E and G on the map.'],
 ['03','Scales','A major scale follows whole, whole, half, whole, whole, whole, half steps. Natural minor has a lowered 3rd, 6th and 7th.','Compare C major and C minor on your instrument.'],
 ['04','Chords','Stack a root, third and fifth. Major uses 1–3–5; minor lowers the third. A seventh adds another color.','Choose chord tones and compare major, minor and dominant 7.'],
 ['05','Keys & fifths','A key centers a scale on its root. The circle connects keys a fifth apart; each major key shares its notes with a relative minor.','Select neighbors on the circle and compare their notes.'],
 ['06','Make it yours','Try a I–IV–V progression: build major chords on the first, fourth and fifth notes of a major scale.','In C, play C, F and G in the instrument, then find their notes on the map.']
];
$('#lessons').innerHTML=lessons.map(([n,title,body,tryIt])=>`<details class="lesson"><summary><span>${n}</span><strong>${title}</strong><b>↗</b></summary><p>${body}</p><p class="lesson-try">TRY IT / ${tryIt}</p></details>`).join('');
$('#root').innerHTML=NOTES.map((n,i)=>`<option value="${i}">${n}</option>`).join('');
$('#chord').innerHTML=Object.entries(CHORDS).map(([id,c])=>`<option value="${id}">${c.label}</option>`).join('');
let audio;
function play(midi) { try { audio ||= new AudioContext(); audio.resume(); const o=audio.createOscillator(), g=audio.createGain(), t=audio.currentTime; o.type='triangle'; o.frequency.value=frequency(midi); g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(.16,t+.015); g.gain.exponentialRampToValueAtTime(.0001,t+.65); o.connect(g).connect(audio.destination); o.start(t); o.stop(t+.67); } catch {} }
function settings(){return {instrument:$('#instrument').value,tuning:$('#tuning').value,root:Number($('#root').value),pattern:$('#pattern').value,chord:$('#chord').value};}
function tuningOptions(){const instrument=$('#instrument').value; $('#tuning-label').hidden=instrument==='piano'; if(instrument!=='piano') $('#tuning').innerHTML=Object.entries(TUNINGS[instrument]).map(([id,t])=>`<option value="${id}">${t.label}</option>`).join('');}
function board(tuning, selected, root) {
 const rows=[...tuning].map((open,i)=>({open,i})).reverse();
 return `<div class="fretboard"><div class="fret-row fret-numbers"><span></span>${Array.from({length:13},(_,f)=>`<span>${f===0?'OPEN':f}</span>`).join('')}</div>${rows.map(({open,i})=>`<div class="fret-row"><span class="string-name">${name(open)}</span>${Array.from({length:13},(_,f)=>{const midi=open+f, active=selected.includes(pc(midi)); return `<button class="fret-note ${active?'active':''} ${active&&pc(midi)===root?'root':''}" data-midi="${midi}" data-string="${i}" data-fret="${f}" aria-label="${name(open)} string, fret ${f}, ${name(midi)}"><span>${active?name(midi):''}</span></button>`}).join('')}</div>`).join('')}</div>`;
}
function render(){const s=settings(), tones=s.pattern==='all'?NOTES.map((_,i)=>i):s.pattern==='chord'?chordTones(s.root,s.chord):SCALES[s.pattern].map(n=>pc(s.root+n));
 $('#map-caption').textContent=`${s.pattern==='all'?'All twelve notes':s.pattern==='chord'?`${name(s.root)} ${CHORDS[s.chord].label}`:`${name(s.root)} ${$('#pattern').selectedOptions[0].textContent}`} · ${tones.map(name).join('  ·  ')}`;
 if(s.instrument==='piano') { $('#note-map').innerHTML=`<div class="piano">${Array.from({length:25},(_,i)=>{const midi=48+i, black=[1,3,6,8,10].includes(pc(midi)), active=tones.includes(pc(midi));return `<button class="piano-key ${black?'black':'white'} ${active?'active':''} ${active&&pc(midi)===s.root?'root':''}" data-midi="${midi}" aria-label="${name(midi)} ${Math.floor(midi/12)-1}"><span>${active?name(midi):''}</span></button>`}).join('')}</div>`; }
 else $('#note-map').innerHTML=board(TUNINGS[s.instrument][s.tuning].notes,tones,s.root);
 renderLibrary(s); }
function renderLibrary(s){const c=CHORDS[s.chord], tones=chordTones(s.root,s.chord); let html=`<div class="chord-name">${name(s.root)} <span>${c.label}</span></div><p class="chord-formula">${c.formula} <span> / </span> ${tones.map(name).join(' · ')}</p>`;
 if(s.instrument==='piano') html+='<p class="learn-hint">Play the highlighted chord tones on the piano map. Switch “Show” to chord tones to see them.</p>';
 else { const shapes=findVoicings(TUNINGS[s.instrument][s.tuning].notes,s.root,s.chord,5); html+=shapes.length?`<p class="learn-hint">Frets listed low string → high string. × means mute; 0 means open. Shapes use frets 0–4 and put the root in the bass.</p><div class="shape-list">${shapes.map(shape=>`<button class="shape" data-shape="${shape.join(',')}" aria-label="Play chord shape ${shape.map(f=>f<0?'muted':f).join(', ')}">${shape.map(f=>f<0?'×':f).join('  ')} <span>▶</span></button>`).join('')}</div>`:'<p class="learn-hint">No compact root-in-bass shape found in frets 0–4 for this tuning. Try another tuning or chord.</p>'; } $('#chord-library').innerHTML=html; }
const circleRoots=[0,7,2,9,4,11,6,1,8,3,10,5], circleNames=['C','G','D','A','E','B','F♯','D♭','A♭','E♭','B♭','F'], relative=['Am','Em','Bm','F♯m','C♯m','G♯m','D♯m','B♭m','Fm','Cm','Gm','Dm'];
function renderCircle(){const root=Number($('#root').value); $('#circle').innerHTML=circleRoots.map((n,i)=>`<button class="circle-key ${n===root?'selected':''}" data-root="${n}" style="--i:${i}" aria-pressed="${n===root}"><strong>${circleNames[i]}</strong><small>${relative[i]}</small></button>`).join(''); const i=circleRoots.indexOf(root); $('#circle-detail').textContent=`${circleNames[i]} major / ${relative[i]}: ${SCALES.major.map(n=>name(root+n)).join(' · ')}. Relative major and minor share these pitch classes.`; }
$('#instrument').addEventListener('change',()=>{tuningOptions();render();});
$('#tuning').addEventListener('change',()=>{render();});
for(const id of ['root','pattern','chord']) $('#'+id).addEventListener('change',()=>{render();renderCircle();});
$('#note-map').addEventListener('click',e=>{const b=e.target.closest('[data-midi]');if(b)play(Number(b.dataset.midi));});
$('#circle').addEventListener('click',e=>{const b=e.target.closest('[data-root]');if(b){$('#root').value=b.dataset.root;render();renderCircle();}});
$('#chord-library').addEventListener('click',e=>{const b=e.target.closest('[data-shape]');if(!b)return;const s=settings(), strings=TUNINGS[s.instrument][s.tuning].notes; b.dataset.shape.split(',').map(Number).forEach((f,i)=>{if(f>=0)setTimeout(()=>play(strings[i]+f),i*35);});});
tuningOptions();render();renderCircle();
