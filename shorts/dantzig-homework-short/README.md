# Dantzig Homework Short — Production & Architecture Guide

**Project Directory:** `shorts/dantzig-homework-short/`  
**Current State:** `v1.mp4` rendered, QA verified (0 errors, 100% gate pass rate)  
**Resolution & Specs:** `1080x1920 @ 30.0 fps` (9:16 vertical), `1279 frames` (`42.63 s`), `-14.13 LUFS`  
**Story Subject:** George Dantzig, UC Berkeley 1939 — arriving 20 minutes late to class, mistaking two world-famous unproven statistical theorems on the blackboard for homework, and accidentally solving both over the weekend.

---

## 1. Directory Structure

```
shorts/dantzig-homework-short/
├── VERSION                         # "v1" (increment to v2 on new renders; never overwrite prior renders!)
├── package.json                    # Scripts: build, check, render, post-render QA
├── tsconfig.json                   # Path aliases pre-wired to engine/*
├── index.html                      # Three.js canvas mount point for Chrome capture
├── assets/                         # 3D models & colormap textures (shared from wren-pillars)
│
├── data/
│   ├── script.json                 # 8-beat viral loop script with prosody metadata
│   ├── lines.json                  # Timestamps per spoken beat (from Whisper alignment)
│   ├── words.json                  # Word-level timestamps (155 words; first word at 0.02s)
│   ├── words.txt                   # Plain text word dump
│   ├── voice.wav                   # 48 kHz mono PCM master narration from Qwen3-TTS (Ryan voice)
│   ├── voice_env.json              # Frame-by-frame (30 fps) RMS envelope for puppet syllable lip-sync
│   ├── mix.wav                     # Mastered stereo soundtrack (-14.13 LUFS, -1.2 dBTP)
│   └── shots.json                  # Camera take intervals and beat boundaries
│
├── src/                            # Declarative project source code
│   ├── main.ts                     # Runtime entry point mounting mountShortApp from engine/look/renderer.ts
│   ├── timeline.ts                 # Shot boundary clock definitions and beat mappings
│   ├── solids.ts                   # Physical collision AABB volumes (desks, chalkboard, bookshelves, porch)
│   ├── set.ts                      # 3D world builder (1939 lecture hall, blueprint cutaway, office, porch)
│   ├── stage.ts                    # Cast blocking, micro-acting, eye-saccades, FX cards, and lip-sync
│   ├── takes.ts                    # 8-shot camera grammar, continuous cameraDrift(), and thin-lens DoF
│   ├── look.ts                     # 3-Act lighting switcher (Day -> Night-Blue Blueprint -> Golden Sunset)
│   └── run_gates.ts                # Standalone mathematical CI gatekeeper runner
│
├── audio/
│   ├── build_soundtrack.py         # Sparse audio design (>= 65% music-free, micro-Foley placement)
│   └── dsp.py                      # Pure numpy/wave audio filtering and mastering utilities
│
├── review/
│   ├── sheet_shots.jpg             # 8-shot contact sheet with frame timestamps
│   ├── sbs_day.jpg                 # Side-by-side luminance & contrast diff vs wren-pillars (Day)
│   ├── sbs_night.jpg               # Side-by-side diff vs wren-pillars (Night Blueprint)
│   ├── sbs_golden.jpg              # Side-by-side diff vs wren-pillars (Golden Sunset)
│   └── qa/report.md                # Comprehensive post-render QA scorecard
│
├── renders/
│   └── v1.mp4                      # Final rendered video (29.1 MB, 1080x1920 @ 30fps)
│
└── tools/
    └── kaggle_tts_job/             # Kaggle Qwen3-TTS + Faster-Whisper generator job files
```

---

## 2. Story Formula & The 8 Shots

| Shot | Frames | Spoken Line | Scene Zone | Visual Action |
|---|---|---|---|---|
| **1** | `0 - 138` | *"In 1939, a student arrived late to math class..."* | Lecture Hall | George slips past rows of wooden desks while professor writes on chalkboard. |
| **2** | `139 - 280` | *"He frantically scribbled down the two blackboard problems..."* | Lecture Hall | Close-up over George's shoulder copying the blackboard equations. |
| **3** | `281 - 422` | *"Apologizing days later for taking so long..."* | Neyman's Office | George stands humbly holding paper stack at Professor Neyman's wooden desk. |
| **4** | `423 - 570` | *"The professor had simply written unproven theorems..."* | Lecture Hall | Professor Neyman turning purple with temple steam and alarm eyes. |
| **5** | `571 - 720` | *"George Dantzig genuinely assumed it was homework..."* | Porch | George sitting on porch steps with golden pencil, thinking casually. |
| **6** | `721 - 870` | *"Einstein’s peers spent thirty years failing..."* | Blueprint Cutaway | Dark navy 3D blueprint zone with glowing probability ribbon and `"UNSOLVED"` card. |
| **7** | `871 - 1020` | *"Until Sunday morning, when the professor banged on his door..."* | Porch / Door | Neyman banging on George's front door holding bound thesis book. |
| **8** | `1021 - 1279` | *"Holding his papers bound as a doctoral thesis... just because"* | Lecture Hall | Smooth camera glide back to exact Frame 0 composition, seamlessly looping back into Shot 1. |

---

## 3. The 3 Distinct 3D Environments (`src/set.ts`)

1. **1939 UC Berkeley Lecture Hall (`z = 0` zone):**
   - Mullioned Gothic windows with dust-mote sunbeams.
   - Oak wainscot paneling and elevated lecture podium.
   - 3 rows of student desks and a wide slate chalkboard with chalk formulas.
2. **Act 2 Mathematical Blueprint Cutaway (`z = -30` zone):**
   - Deep navy-blue infinite grid with glowing coordinate axes.
   - Sweeping 3D parametric tube ribbon representing Gaussian probability distributions.
   - Comic 2D badges: `"UNSOLVED (30 YRS)"` and `"PROVED!"`.
3. **Professor Neyman's Study & Front Porch (`z = 30` zone):**
   - Antique bookshelves lined with varied leather books, rolled diplomas, and banker's desk lamp.
   - Craftsman front door with stone step, mail slot, and brass knocker.

---

## 4. Key Engineering Contracts & Automated Gates

Before rendering any video, run the standalone gatekeeper to verify all mathematical physical and framing rules:
```powershell
node ../../wren-pillars-short/node_modules/esbuild/bin/esbuild src/run_gates.ts --bundle --platform=node --format=esm --alias:engine=../../engine --outfile=dist/run_gates.mjs
node dist/run_gates.mjs
```

### Gates Enforced:
1. **Physical Solid Collisions:** 0 overlapping AABB bounding boxes (`checkSolids`).
2. **Actor Grounding:** $|y - y_{floor}| \le 0.035\text{ m}$ for all active actors.
3. **Dead Holds:** 0 frames where character micro-acting (breathing, saccade, tilt) freezes for $> 1.5\text{ s}$.
4. **9:16 Vertical Framing Safety (NDC Projection):**
   - **Headroom:** Actor top $\le 0.90$ NDC (no top edge clipping).
   - **Horizontal Margins:** Actor bounding box strictly within $[-0.94, +0.94]$ NDC.
   - **Caption Clearance:** Face center must stay above the bottom subtitle zone ($\ge -0.35$ NDC).
   - **Occlusion Raycasting:** Props and scenery must never block character eyes.

---

## 5. Audio Design & Standards (`audio/build_soundtrack.py`)

- **Total Speech Duration:** `42.63 s` (1279 frames).
- **TTS Engine:** Kaggle Qwen3-TTS (`Ryan` custom voice model) + WSOLA pitch-preserving time-scaling for conversational cadence.
- **Sparse Soundtrack Contract:**
  - Shots 1 to 5 (`0.0s - 24.0s`): **100% dry** (zero background music; pure voice + diegetic micro-Foley: chalk scratching, desk squeaks, paper rustles).
  - Shot 6 (`24.0s - 29.0s`): Soft synth atmospheric pad at `-22 LU` under voice for the mathematical revelation.
  - Shots 7 & 8 (`29.0s - 42.63s`): Door knocking Foley, paper thud, and gentle resolution chime.
- **Mastered Output (`data/mix.wav`):**
  - Integrated Loudness: `-14.13 LUFS` (target: `-14.0 ± 0.5 LUFS`)
  - True Peak: `-1.20 dBTP` (target: $\le -1.2\text{ dBTP}$)
  - Voice-to-Bed Margin: `21.6 dB` (target: $\ge 20\text{ dB}$)

---

## 6. How OpenCode Can Iterate on `v2`

1. **Modify Staging or Cameras:**
   - Character adjustments: `src/stage.ts`
   - Camera framing or FOV: `src/takes.ts`
   - Scenery additions: `src/set.ts`
2. **Update Version:**
   - Change `VERSION` file from `v1` to `v2`.
3. **Run Checks & Gates:**
   - `npm run check` (Headless WebGL validation)
   - `node dist/run_gates.mjs` (Hard physical/framing gates)
4. **Render:**
   - `npm run render` (Renders `renders/v2.mp4` in 250-frame segments with throttled FFmpeg)
5. **Post-Render QA:**
   - `C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe ..\..\engine\tools\short_qa.py renders/v2.mp4 review/qa data/shots.json`
