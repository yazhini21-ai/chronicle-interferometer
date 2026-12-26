# G1525: Chronicle Interferometer

A playable 2D strategy puzzle game built with **HTML5 Canvas**, **CSS**, and **vanilla JavaScript** — styled as an illuminated medieval manuscript with parchment leaves, gilded wax seals, fading iron-gall ink, and engraved water channels.

No external libraries, frameworks, audio files, or CDN links are used.

---

## Playable Concept

Two opposing ripple streams travel toward each basin along narrow engraved aqueducts. By shifting brass **wave-splitters** between marked Roman detent positions, you align **crest (`+`) against trough (`−`)** until the streams cancel out (**Δφ = 180°**, destructive interference). Once the water stills to golden silence, molten gold pours around the basin and stamps a permanent **wax seal**.

### Core Mechanics
- **Directional Wave & Phase Readability**: Every channel animates traveling crests (solid luminous beads), troughs (hollow arcs), sinusoidal wave ribbons, and moving directional chevrons (`›`). Each target basin displays the live colliding resultant waveform plus a dual-needle **phase astrolabe dial** showing `Δφ`.
- **10-Second Rising Water Cycle**: Every **10 seconds**, the water level surges above the etched `AQVA ALTA` tide mark after a 1.5-second surge warning. Any lower levers physically submerged beneath the rising waterline become **temporarily locked** (with shackles, splash feedback, and muted clunk audio) until the tide recedes. Aligned levers stay pinned in place underwater and keep sealing.
- **Fading Marginalia Ink (Visible Time Limit)**: The illuminated Latin-style marginalia flanking both sides of the folio visibly oxidizes and dissolves from bottom to top as time runs down, shedding drifting ink dust along the active fade frontier. Below 25%, the manuscript rubric pulses crimson.

---

## Levels (Single-Screen Design)

| Folio | Title | Lanes & Targets | Splitters | Time Limit | High Tide Duration |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Folio I** | *The First Confluence* | 1 target (guided tutorial) | 2 (`S1` dry, `S2` tidal) | 65s | 3.0s every 10s |
| **Folio II** | *The Twin Aqueducts* | 2 split lanes, 2 separate targets | 4 (`S1` dry, `S2–S4` tidal) | 48s | 4.0s every 10s |

Both folios render inside a responsive single-screen `100vw × 100vh` manuscript layout with zero scrolling, a compact HUD bar (Seals, Tide Cycle, Marginalia Ink, Folio switcher, SFX mute, Pause, Restart), pause menu, clear Win and Lose overlays, and instant restart.

---

## Controls

| Action | Mouse | Keyboard |
| :--- | :--- | :--- |
| Select wave-splitter | Hover / click | `1`–`4`, `Tab`, `Shift+Tab`, `↑`/`↓` (`W`/`S`) |
| Shift splitter forward | Left-click dial | `→`, `D`, `Space`, `Enter` |
| Shift splitter backward | Right-click / `Shift`+Click | `←`, `A` |
| Jump directly to notch | Click Roman notch (`I`, `II`, `III`) | — |
| Pause / Resume | **Pause** button | `P` or `Escape` |
| Instant Restart | **Restart** button | `R` |
| Toggle Web Audio SFX | **SFX** button | `M` |

---

## Architecture & File Layout

All scripts attach cleanly to the `window.Chronicle` namespace via classic IIFEs, so the game works identically whether opened over a local HTTP server or directly via `file://`:

```text
chronicle-interferometer/
├── index.html                  # Single-screen game shell, HUD, and overlays
├── verify.html                 # Browser-based verification suite runner
├── css/
│   └── style.css               # Illuminated manuscript styling & responsive fit
├── src/
│   ├── namespace.js            # Shared constants, palette, logical viewport, math
│   ├── wave.js                 # Phase normalization, interference & polyline sampling
│   ├── tide.js                 # 10s water cycle, warning lead, and lever lockout rules
│   ├── levels.js               # Folio I tutorial & Folio II twin-lane definitions
│   ├── state.js                # Simulation loop state, sealing, win/lose/pause/restart
│   ├── particles.js            # Gold seal bursts, water splashes, and ink dust
│   ├── audio.js                # Procedural Web Audio synthesizer (no external files)
│   ├── textures.js             # Offscreen procedural parchment grain & flourishes
│   ├── render-marginalia.js    # Rubric header, tide-mark rule, fading marginalia ink
│   ├── render-channels.js      # Engraved water troughs, ripples, chevrons, emitters
│   ├── render-devices.js       # Wave-splitters, marked detents, locks, target seals
│   ├── render-tide.js          # Rising water wash, meniscus foam, feedback toasts
│   ├── renderer.js             # Master canvas render orchestrator
│   ├── input.js                # Unified mouse & keyboard input controller
│   ├── ui.js                   # DOM HUD updater, overlays, and button bindings
│   └── main.js                 # DPI-aware canvas sizing, RAF loop, event bridge
└── tests/
    └── verify.js               # Automated checks for math, levels, tides, lockouts, states
```

---

## Running Locally

Open `index.html` directly in any modern browser, or serve the directory locally:

```bash
python -m http.server 8080
```

Then visit `http://localhost:8080/index.html`.

---

## Browser-Based Verification Suite

Open `verify.html` (directly or via `http://localhost:8080/verify.html`) to execute the automated test suite covering:
1. Wave interference math (`0°`, `90°`, `180°`, wrap-around normalization).
2. Level 1 tutorial loading, step-by-step guidance hints, cancellation, and win state.
3. Level 2 twin split lanes, independent target sealing, and win state.
4. 10-second water cycles (warning phase at `8.5s`, high tide at `10s`, ebb, second cycle at `20s`).
5. Lever lockouts underwater during high tide (dry upper splitter stays free; aligned lower levers stay pinned).
6. Fading marginalia ink depletion and Lose state.
7. Pause/resume freezing and instant restart resetting every field cleanly.
8. Pointer hit-testing (bodies and direct Roman notches) and offscreen canvas rendering for both levels.
9. Zero external CDN/script/stylesheet dependency verification.
