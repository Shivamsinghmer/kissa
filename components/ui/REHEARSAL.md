# Kissa landing rehearsal

## Design

The StageShow Story example pairs a primary view with smaller controls that explain what is happening. Kissa uses its existing house captures, demo voices and interactive buttons for that composition. The hero remains unchanged. The FAQ links to the public walkthrough, and the closing scene switches between village and city.

## Playback

The memory gallery shows the neem tree, charpai, radio and courtyard for five seconds each. The next loop returns to the tree. Selecting a picture plays that story. Rotation pauses for playback, when the gallery leaves the viewport and in a hidden tab. Reduced motion starts with rotation off. The caption picker changes the translation without changing the interface.

## Review

- Captured a complete loop at 390 × 844 and 1280 × 720 in Chrome with all four scenes and a return to the first. The longer courtyard excerpt moved the controls on the phone. Reserved three lines for narrow English excerpts.
- Reviewed the six sections at desktop and phone sizes. Reduced the waveform height at 320 × 640 to keep the language section on one screen. Longer translations and expanded FAQ answers can grow vertically.
- Ran StageShow's `auditLayout` on each settled section at both loop widths. No layout findings. One moving control in the gallery was deferred at each width. Check the motion and pause state with `e2e/entry.spec.ts`.
- The native page uses live links and audio instead of a simulated Stage. The kit's `film.mjs --gate` only inspects kit stages. No kit motion pass is claimed for this page. Recheck physical phone playback and local-language line breaks on the next deployment.
