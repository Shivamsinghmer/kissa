# Demo voice samples

These four WAV files are **Sarvam-generated samples**, made with `bulbul:v3`
(hi-IN, speaker `ritu`, 22 kHz) from the fixture lines in `lib/voices.ts`:

| file | voice in the demo | line |
| --- | --- | --- |
| `nani-neem.wav` | Nani | यह नीम मैंने लगाया था, जब तुम्हारी माँ छोटी थी। |
| `papa-charpai.wav` | Papa | इस चारपाई पर दादा जी दोपहर में सोते थे। |
| `chacha-radio.wav` | Chacha | शाम को इसी रेडियो पर विविध भारती चलती थी। |
| `ma-aangan.wav` | Ma | आँगन में सुबह पानी छिड़का जाता था, धूल बैठ जाती थी। |

The people in the demo are invented. Nothing here is a recording of a real
relative, and the voice card says so under every line it plays.

A memory with no sample of its own is spoken by Sarvam at play time through
`/api/voice`; if that is unavailable the card falls back to the browser's own
speech synthesis and labels that plainly instead.
