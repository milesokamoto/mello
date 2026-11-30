# mello

A playable browser instrument for finding chord progressions. Inspired by the approachable harmony workflow of [NOPIA](https://nopia.io/) and the texture of vintage tape keyboards. Original interface; not affiliated with either instrument maker.

> **Note:** This project was generated with AI tools (AI coding assistants) under my direction and review. Expect rough edges.

Released under the [MIT License](LICENSE).

## Run

```sh
npm start
```

Open http://127.0.0.1:5203. The app is static HTML, CSS, and JavaScript. No npm dependencies or build step. The development server requires Python 3; any static server also works.

## Play

The instrument (screen, pads, bend wheel, Shift, loop, and transport) fills the first screen. Tone, Harmony, Arp, Bass, and Rhythm controls sit below it. Open **Settings** (the sliders button in the top bar) for the color theme, **Night mode**, and Reset session. Night mode follows your system theme until you choose a mode, remembers your choice locally, and stays independent of Reset session or playback.

- Click a pad or press **A S D F G H J** to play scale-derived chords.
- Switch **Chords / Notes** to play single scale notes through the same twenty-three instruments. Notes mode is polyphonic: hold several keys at once, or leave Hold on and tap notes to latch/unlatch them into a sustained pad. Choose Low, Middle, or High register. The arp uses your held notes; bass follows the most recently held note. Color and inversion apply only to Chords.
- The mode also applies to the loop, with one note per slot in Notes mode. Playing a pad stops the loop; switching modes stops all voices. This is live playing, not a separate recorded overdub track.
- Choose a root key, major/natural minor scale, a chord color, and inversion. Colors include triad, seventh, ninth, add9, sus2, sus4, sixth/minor sixth, 6/9, eleventh, thirteenth, and power fifths. All colors follow the selected scale by default, with altered notes shown in the chord label. **Allow borrowed notes** gives color tones their standard intervals (for example, a natural sixth in a minor chord) even outside the scale; the third and seventh still follow the scale. Suspended/power shapes also get a perfect fifth when borrowing is enabled. Power fifths have one distinct inversion. The color applies globally to pads, arpeggios, and loop slots; bass stays on the original root.
- **Hold** sustains a chord; switch it off for press-and-release playing.
- Select a chord, then click one of the four loop slots to assign it. Each slot has an independent **1 bar / 2 bars** selector (four beats per bar), saved with the session. Held chords and bass do not retrigger at the extra bar; arps and drums continue. Struck sounds still decay naturally. Empty slots rest for their selected length. Changing a length while playing restarts the loop. Clear loop resets lengths to one bar.
- **Space** starts/stops the loop when focus is outside a form control. **Escape** silences everything.
- Turn on the arp for up, down, up/down, or random motion across one to three octaves, with rates from 1/4 through 1/128 and swing controls. The fastest rate is eight times the old 1/16 limit, while each loop chord still lasts four beats. Shorter arp releases keep fast runs clear.
- Warmth changes the low-pass filter; Wobble modulates tuning; Space blends a stereo convolution reverb. Volume is the master output.
- Choose an instrument from the Tone picker, or use its previous/next arrows. The selection persists with the session.
- Enable **Root bass** to layer Warm pad (soft sustain), Round sub (pure, deep sine), Acid (a squelchy resonant filter that snaps shut on each new chord), or Muted pluck (a short, woody hit) under chords or arpeggios. Bass always uses the harmonic root, regardless of inversion, chord color, or arp octave range. Low uses C2–B2; Deep uses C1–B1. Muted pluck strikes once per new chord and naturally fades, even with Hold or arp on. Its independent sound, level, and toggle do not restart the melody or loop. Empty loop slots are rests; Hold, Stop, and Escape apply to bass too. The bass is centered and dry before the shared compressor/master volume, so the Space effect does not muddy it.
- Enable **Rhythm** to run six one-bar presets with kick, snare, clap, and hi-hats on their own, under live pads, or with the loop: Backbeat, Four on the floor, Half time, Broken beat, Dub pocket, and Bare bones. Click the rhythm grid to create a saved Custom pattern from the current preset. Kick, snare, and clap steps toggle on/off; hats cycle off → closed → open → off. Select Custom to recall your edits after trying a preset. Edits enter on the next unscheduled step without restarting playback. The Kick, Snare, Clap, and Hats buttons mute each lane (Hats covers closed and open hats; open hats show as rings, and a closed hat cuts off a ringing open one). Level controls the blend. Drums share the audio clock, Tempo, and Swing with the arp, stay dry, and ignore pitch bend. Releasing a pad leaves the beat running. Stop silences everything; an enabled rhythm resumes on the next pad or Play. Arp rate, direction, octave span, swing, and on/off changes preserve the loop and drum clock; scheduled notes finish before the new setting takes effect.
- **Shift** changes one voice in every chord, preserving its root and bass. Tap to latch; hold the physical Shift key for a momentary variation. It favors major-seventh-to-flat-seventh, third-to-fourth, suspended-to-third, or seventh-to-sixth moves, honoring the borrowed-note setting. If the color already contains the target tones, one upper voice moves up an octave. The ↟ means a variation of the displayed base chord, with exact pitches shown below. Held chord voices that stay the same keep their envelopes; the loop/arp clock keeps running. Arp changes enter with the next unscheduled note; swing delays alternate notes. Shift is disabled in Notes mode. This is an original variation rule inspired by [the Nopia creator’s description](https://midi.org/innovation-award/nopia-semi-modular-midi-harmony-generator), not a reproduction of its full chord table.
- **Pitch bend** spans ±5 semitones across all textures and bass. It changes active and future voices continuously, leaving noise and modulation rates alone. Drag the spring-centered slider or use its arrow/Home/End keys; release, blur, or cancel to return to zero. Shift latch and bend are performance gestures, not saved automation; Stop clears both.
- Settings and the loop save locally. Audio pauses when the tab is hidden. Reset restores the initial patch and progression.

## Instrument library

| Texture | Sound design |
| --- | --- |
| Soft strings | Detuned sawtooth layers with a soft attack |
| Dusty flute | Sine harmonics and filtered breath noise |
| Ghost choir | Triangle harmonics through a resonant filter |
| Felt piano | Decaying partials and a short hammer transient |
| Worn electric piano | FM tines, stereo tremolo, and a natural decay |
| Music box | High, inharmonic bell partials with faster upper-harmonic decay |
| Dusty guitar | Muted string partials and a short pick transient |
| Reed organ | Slightly detuned reed harmonics with sustained breath |
| Bowed glass | Slowly blooming, nearly harmonic sine layers |
| Granular clouds | Overlapping windowed grains from a generated harmonic source, cached as seamless stereo buffers |
| Velvet vibraphone | Soft metal-bar harmonics and motor tremolo |
| Wurli reeds | Driven reed harmonics and tremolo |
| Analog brass | Detuned saws with a rounded filter swell |
| Wooden marimba | Brief wooden mallet transients and hollow overtones |
| Reverse piano | A synthesized piano-like swell and quick dissolve |
| Wandering accordion | Detuned reed layers and bellows noise |
| Singing bowls | Long, beating inharmonic partials |
| Kalimba | Warm sine tines, slightly out of tune per note, with a soft thumb click |
| Harp | A Karplus-Strong plucked string, rendered once per note and cached; rings out even with Hold on |
| Poly synth | Three detuned saws and a square sub through a slow, resonant filter sweep that keeps drifting while held |
| Haunted tape | Detuned choir and sub-octave, slow pitch drift, breath noise, a moving resonance, and dark stereo echoes |
| Shoegaze guitar | Soft harmonic swells, modulated chorus, and feedback echo |
| Cassette orchestra | Layered saw/triangle/square voices with a rising filter envelope |

Pianos, music box, dusty guitar, kalimba, harp, vibraphone, marimba, and singing bowls decay even when Hold is on. Reverse piano swells then fades. Sustained textures continue until released. Arpeggios shorten the attack so slow pads remain playable at fast rates. All textures use the existing warmth, wobble, and space controls.

For a haunted pad, try **Haunted tape** with a minor scale, Add9 or Ninth, and two-bar loop slots. Wobble adds instability on top of the subtle built-in drift; Space pushes the sound farther away. The voice also works in Notes mode and shortens its attack for the arp.

## Scaffold boundaries

All twenty-three instruments are synthesized Web Audio sketches, **not sampled acoustic instruments or faithful Mellotron emulations**. Granular clouds and Harp use procedurally generated buffers, not uploaded audio. No recording/export, MIDI, account, or backend yet. Google Fonts are optional; system fonts work offline. All sound is generated locally. Audio unlocks on the first interaction.

`src/theory.js` holds chord construction and rhythm math. `src/voices.js` is the instrument catalog and sound generator. `src/rhythm.js` holds the six kick/snare patterns. `src/audio.js` owns envelopes, voice cleanup, and shared effects. `src/instrument.css` styles the instrument page from palette-derived tokens. `src/app.js` owns UI state, keyboard/pointer input, local persistence, and an audio-clock lookahead scheduler. Extend `buildTexture` to introduce licensed multisamples.

## Check

```sh
npm test
npm run check
```

Theory tests cover chord qualities, transposition, extensions, inversions, arpeggio traversal, swing timing, and bass roots across every key and inversion. With the server running, open `/tests/audio-browser.html` and click **Run audio checks** to render 133 real OfflineAudioContext checks: all twenty-three instruments as chords and short arpeggios, clean releases, node cleanup, finite non-silent output without clipping, natural decay on ten struck/swell voices, all four bass sounds checked for pitch, root changes, mute/off, arp layering, panic, and sustained versus decaying envelopes, plus all twenty-three textures at 1/128, 180 BPM, and 60% swing with bass and drums at full level. Four additional rendered pitch checks measure 0 → +5 → −5 → 0 semitones on bass, flute, FM electric piano, and the granular buffer path (using a calibrated source) without retriggering. Harp tuning is measured within 15 cents at five pitches across the range. Each of the five drum sounds (kick, snare, clap, closed and open hat) renders on its own, a closed hat is checked to cut off a ringing open hat, and eleven pattern renders cover all six patterns, disabled/muted lanes and level, clean releases, chord/bend independence, and cancellation of queued hits on Stop. Listening on the target device is still necessary to assess timbre and latency.


With Playwright available, the live-controls browser regression exercises arp edits during sounding/rest slots, custom rhythm editing, keyboard input, saved-pattern recall, mobile layout, and the rendered audio suite:

```sh
MELLO_URL=http://127.0.0.1:5203 node tests/live-controls-browser.mjs
```

Set `PLAYWRIGHT_MODULE` to an absolute Playwright module path and `CHROMIUM_PATH` to a Chrome executable if using a shared browser runtime. Use a fresh browser context: the check seeds its own local session.
