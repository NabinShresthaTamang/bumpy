# Bumpy: The Last Frog

A hand-drawn, fully offline browser game. Bumpy is the last frog on Earth, and the flies have become a hive mind. They took the sky — he's taking it back, one bite at a time.

**Play:** open `index.html` in any modern browser (double-click works — nothing to install, no server needed).

---

## Controls

| Action | Mouse + keyboard | Touch |
| --- | --- | --- |
| Hop along the lily pads | `A` / `D` or `←` / `→` | on-screen arrow buttons |
| Aim Bumpy's tongue | move the mouse | tap where you want to lick |
| Lick / shoot | `Click` or `Space` | tap |
| Pause / resume | `P` or `Esc` | pause button |
| Mute / unmute | `M` | speaker buttons |

The game is designed for a 16:9 screen. It scales to any window or phone size; on a portrait phone a small hint asks you to turn it sideways.

---

## How the swamp works

- **The Swarm meter** (0–100%) is the real enemy. It never stops growing on its own, and every missed lick, hatched egg, popped spore pod and brood pulse feeds it. Every fly you swallow pushes it back. If it fills to 100%, the swarm buries the lily pad.
- **Chain:** catches in quick succession build a chain (up to ×2.6). A miss, a popped pod or a stun breaks it, and so does the Queen knocking you around.
- **Heft:** every few meals Bumpy gets heavier. Heft is a trade: longer reach and a bigger lily pad, but a slower hop and a slower tongue reload.

  | Meals eaten | Heft | Reach | Hop speed | Tongue reload |
  | --- | --- | --- | --- | --- |
  | 0 | I | 392 | 560 px/s | 0.44 s |
  | 6 | II | 418 | 500 px/s | 0.50 s |
  | 14 | III | 444 | 440 px/s | 0.55 s |
  | 24 | IV | 470 | 380 px/s | 0.61 s |
  | 36 | V | 496 | 320 px/s | 0.66 s |

### The cast

| Thing | What it does |
| --- | --- |
| **Drone** (100 pts) | The everyday fly. Gentle, lazy curves. |
| **Dart** (150 pts, cyan) | Fast and zig-zagging. Lead your aim. |
| **Bait** (180 pts, orange) | Hovers in loops around spore pods — tempting, but its hiding spot is dangerous. |
| **Guard** (300 pts, armoured) | Wears a cracked-chitin shell. The first lick cracks it, the second eats it. |
| **Egg** (40 pts) | Appears in Acts I & II. Eat it before the timer runs out or it hatches into more swarm. |
| **Spore pod** | Glowing green bulbs sitting on the water. Touch one and it bursts: stun, toxic cloud and a big jump in the Swarm meter. Leave them alone. |

### The three acts

1. **Act I — The Silent Swamp** *(3 waves)*: drones, then the first darts. No pods yet. A gentle warm-up that teaches aim, lead and eggs.
2. **Act II — The Swarm Learns** *(4 waves)*: spore pods, darts, baits and armoured guards. Nothing is safe to lick blindly.
3. **Act III — The Queen's Nest** *(boss)*: the Queen arrives with two guard escorts. Every lick knocks off one of her ten health pips. She calls up minions, launches brood pulses that swell the Swarm meter, and rains spore bombs that leave toxic clouds on the water — hop out of the marked landing zones. At half health she **enrages**: her attacks come faster and the brood grows quicker. When she is spent, the swarm scatters, the pressure drops, and one last lick starts the ending.

Every act ends on a story card; if you fall, **Try this act again** restarts the current act from its opening (your earlier acts are kept).

### Endings

There are two, decided after the Queen falls:

- **Eat the last fly** — Ending 1: *The Last Bite.*
- **Let it live** — Ending 2: *The Only Other Thing Alive.*

The title screen tracks your best score and how many endings you have found (saved in `localStorage`).

---

## Tips from the swamp

- Aim slightly ahead of a fly. The tongue is fast, but darts are faster than they look.
- Darts zig-zag on a steady beat — shoot on the turn.
- Bait flies orbit pods at a fixed distance. Aim at the fly, never at the pod beside it.
- A miss costs about two catches of progress. If a shot looks doubtful, don't take it; an empty tongue reloads anyway.
- The HUD shifts from *Stirring* to *Swarming* at 60% and to **Frenzy!** at 82%; past about 80% the swamp itself starts to close in with a pulsing red vignette.
- In the Queen fight, keep moving out of bomb rings first, then lick. The guards orbiting her will soak up a tongue if they drift across your line.

---

## Project layout

```
bumpy/
├── index.html               all screens and overlays (title, how-to, story, HUD, pause, endings)
├── style.css                storybook interface; every size derives from one scaled unit
├── assets/
│   ├── favicon.svg
│   └── fonts/               embedded woff2 fonts (Baloo 2, Nunito) + their OFL licence texts
└── js/
    ├── audio.js             procedural Web Audio: adaptive pentatonic music + all sound effects
    ├── art.js               procedural Canvas 2D art: backdrop, Bumpy, flies, pods, Queen, FX
    └── game.js              state, simulation, rendering, input, UI wiring
```

- **No dependencies, no build step, no network calls.** Three plain scripts load in order; fonts are embedded as data URIs so the game looks the same over `file://` as over `http://`.
- **Art** is drawn at runtime (with cached static layers) at a 1280×720 logical size and sharpened to the display's device pixel ratio.
- **Audio** is synthesized with Web Audio (no audio files): a pentatonic sequencer that shifts between title, calm, tense, boss and dawn moods, plus every effect. It starts on your first click or key press, per browser autoplay rules.
- **Saves** use `localStorage` keys `bumpy.best`, `bumpy.endings`, `bumpy.muted` and `bumpy.seenHowto`.

### Developer notes

- `window.__bumpy.snapshot` returns the live game state (mode, swarm, flies, boss, run stats).
- `window.__bumpy.skipToAct(0 | 1 | 2)`, `forceSpent()`, `setBossHp(n)`, `setSwarm(v)`, `clearWave()`, `setMeals(n)` and `pause()` / `resume()` are handy for testing specific moments.
- Tuning lives in the `ACTS` table at the top of `js/game.js` (waves, swarm rates, egg cadence, pods, boss HP, tips) and in `playerStats` / `heftForMeals`.

## Credits

- Design, code, art and sound: built as an original project for the Bumpy premise.
- Typefaces: **Baloo 2** (Ek Type) and **Nunito** (Vernon Adams et al.), both under the SIL Open Font License 1.1 — licence texts are in `assets/fonts/`.
