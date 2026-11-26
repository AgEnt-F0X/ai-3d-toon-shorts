# OpenCode Handover Guide — Faceless 3D/2D Cartoon Shorts Pipeline

**Workspace Root:** `C:\Users\Admin\Videos\faceless-shorts-skill`  
**Date:** November 25, 2026  
**Latest Production Short:** `shorts/dantzig-homework-short/` (`v1.mp4` rendered & verified)  
**Gold Look Benchmark:** `shorts/wren-pillars-short/` (**100% untouched**)  

---

## 1. What This System Is
This repository contains an automated, code-only production pipeline for creating **viral, 30–50s vertical animated shorts** (`1080x1920 @ 30 fps`) in the `@ricksclips3000` style:
- **Visuals:** Hand-painted, black-ink-outlined Three.js 3D world with 3-Act lighting (`Day` $\rightarrow$ `Night-Blue Blueprint Cutaway` $\rightarrow$ `Golden Sunset`), shallow thin-lens DoF, and 2.5D puppet cartoon characters with syllable lip-sync and comic FX cards.
- **Narrator & Cloud AI:** Free offloaded TTS synthesis via **Qwen3-TTS** (`Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice`) with a single locked narrator voice (`Ryan`) + `faster-whisper` word alignment run on **Kaggle** (`kshitizs1ngh/qwen3-tts-shorts-narrator`).
- **Audio:** Sparse sound design ($\ge 65\%$ of video has zero melodic music; voice-to-bed margin $\ge 20\text{ dB}$), realistic scene-matched micro-Foley, mastered to `-14.0 LUFS` / $\le -1.2\text{ dBTP}$.
- **Architecture:** One shared core engine in `engine/` + thin declarative per-video configs (`script.json`, `timeline.ts`, `solids.ts`, `set.ts`, `stage.ts`, `takes.ts`) + automated CI mathematical gates (`run_gates.mjs`).

---

## 2. Directory Layout & Folder Locations

```
C:\Users\Admin\Videos\faceless-shorts-skill\
├── engine/                          <-- SHARED CORE ENGINE (NEVER rewrite per short!)
│   ├── core/                        <-- clock.ts (deterministic FPS=30, springs), solids.ts (AABB, raycast), staging.ts
│   ├── camera/                      <-- camera.ts (solveCamera, drift, dolly), takes_api.ts (ShotDef, layersAt)
│   ├── chars/                       <-- charparts.ts (24 outfits, 15 props, 14 FX cards), rig.ts (Puppet rig, Actor)
│   ├── look/                        <-- lights.ts (3-act presets), ink.ts (InkPass), shade.ts, lensblur.ts (thin-lens DoF),
│   │                                    captions.ts (kinetic subtitles), sky_rig.ts, renderer.ts (mountShortApp)
│   ├── kits/                        <-- geometry.ts, props3d.ts (16+ parametric 3D builders), town_hall/, street_1930s/
│   ├── check/                       <-- check_logic.ts (grounding, collisions), check_framing.ts (NDC projection), gates.ts
│   └── tools/                       <-- sheet.py (contact sheets), sbs.py (luminance/contrast diffs), capture.mjs, short_qa.py
│
├── shorts/
│   ├── dantzig-homework-short/      <-- ACTIVE PRODUCTION SHORT (UC Berkeley 1939 miracle)
│   │   ├── src/                     <-- Thin project sources: set.ts, stage.ts, takes.ts, solids.ts, look.ts, timeline.ts
│   │   ├── data/                    <-- voice.wav (42.63s), lines.json, words.json, voice_env.json, mix.wav
│   │   ├── audio/                   <-- build_soundtrack.py (sparse sound design, micro-Foley)
│   │   ├── review/                  <-- sheet_shots.jpg, sbs_day.jpg, sbs_night.jpg, sbs_golden.jpg, qa/report.md
│   │   └── renders/                 <-- v1.mp4 (42.63s, 1080x1920 @ 30fps, 1279 frames)
│   │
│   ├── wren-pillars-short/          <-- GOLD VISUAL BENCHMARK (DO NOT MODIFY!)
│   └── balloon-sheep-short/         <-- Reference project
│
├── skills/ricks-3d-toon-shorts/     <-- UPGRADED SKILL INSTRUCTIONS & DOCUMENTATION
│   ├── SKILL.md & RULEBOOK.md       <-- Master production rules, mathematical gates, audio targets
│   ├── references/                  <-- 01_WORKFLOW, 02_STORY_FORMULA, 03_CAMERA_GRAMMAR, 04_SHAPE_GUIDE, 05_AGENT_TEAM, 06_CHECKS
│   └── templates/_template/         <-- Thin per-video template for scaffolding new shorts
│
└── library/                         <-- PERSISTENT ASSET CATALOG
    ├── characters/                  <-- CHARACTERS.md, characters.json
    └── environments/                <-- ENVIRONMENTS.md
```

---

## 3. Tool & Python Paths on This Machine

| Tool / Subsystem | Exact Path / Command |
|---|---|
| **Python (PIL, Gates, Contact Sheets, Short QA):** | `C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe` |
| **Kaggle CLI:** | `kaggle` (authenticated at `C:\Users\Admin\.kaggle\access_token`) |
| **FFmpeg:** | `ffmpeg.exe` (in system PATH) |
| **esbuild & Node:** | `node wren-pillars-short/node_modules/esbuild/bin/esbuild` or `npx esbuild` |

---

## 4. How to Work on the Active Short (`shorts/dantzig-homework-short`)

### A. Review Existing `v1` Output
- **Final Render:** `shorts/dantzig-homework-short/renders/v1.mp4` (42.63s, 1279 frames, -14.13 LUFS, clean loop)
- **QA Report:** `shorts/dantzig-homework-short/review/qa/report.md`
- **Contact Sheet:** `shorts/dantzig-homework-short/review/sheet_shots.jpg`
- **Side-by-Side Look Diffs:** `shorts/dantzig-homework-short/review/sbs_day.jpg`, `sbs_night.jpg`, `sbs_golden.jpg`

### B. Make Creative Edits (Staging, Blocking, Framing)
- **Characters & Props:** Edit `src/stage.ts` (actor positions, outfits, eye saccades, FX cards).
- **Camera & Takes:** Edit `src/takes.ts` (camera positions, FOV, look targets).
- **3D Environment:** Edit `src/set.ts` (lecture hall, chalkboard, blueprint cutaway, office).

### C. Run Verification Gates (Mandatory before render!)
Bundle and run the mathematical gatekeeper CLI:
```powershell
node wren-pillars-short/node_modules/esbuild/bin/esbuild shorts/dantzig-homework-short/src/run_gates.ts --bundle --platform=node --format=esm --alias:engine=./engine --outfile=shorts/dantzig-homework-short/dist/run_gates.mjs
node shorts/dantzig-homework-short/dist/run_gates.mjs
```
*Gate Rules enforced:*
- Collision overlap between solid AABB volumes = 0
- Character foot grounding: $|y - y_{floor}| \le 0.035\text{ m}$
- Dead holds (zero micro-acting): 0 spans $> 1.5\text{ s}$
- 2D Framing (NDC): Headroom $\le 0.90$, horizontal margin $[-0.94, +0.94]$, face center above caption zone ($\ge -0.35$).

### D. Re-rendering Video (`v1` $\rightarrow$ `v2`)
1. Update `VERSION` in `shorts/dantzig-homework-short/VERSION` to `v2` (never overwrite prior versions).
2. Build bundle:
   ```powershell
   cd shorts/dantzig-homework-short
   npm run build
   ```
3. Test WebGL rendering headless:
   ```powershell
   npm run check
   ```
4. Render full MP4:
   ```powershell
   npm run render
   ```
5. Run QA:
   ```powershell
   C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe ..\..\engine\tools\short_qa.py renders/v2.mp4 review/qa data/shots.json
   ```

---

## 5. Kaggle Cloud TTS & Whisper Workflow
To regenerate or run a new voice script using the free Kaggle T4/CPU runner:
1. Script text is placed in `shorts/<short>/data/script.json`.
2. Push notebook to Kaggle:
   ```powershell
   kaggle kernels push -p shorts/<short>/tools/kaggle_tts_job
   ```
3. Check status until complete:
   ```powershell
   kaggle kernels status kshitizs1ngh/qwen3-tts-shorts-narrator
   ```
4. Download synthesized outputs:
   ```powershell
   kaggle kernels output kshitizs1ngh/qwen3-tts-shorts-narrator -p shorts/<short>/data/
   ```
   Outputs downloaded:
   - `voice.wav` (48 kHz mono PCM)
   - `lines.json` (beat timestamps)
   - `words.json` (word-aligned timestamps)
   - `voice_env.json` (RMS envelope mapped to 30fps frames for syllable lip-sync)

---

## 6. How to Start a Brand-New Short
1. Copy `skills/ricks-3d-toon-shorts/templates/_template/` into `shorts/<new-short-name>/`.
2. Link the shared `node_modules`:
   ```powershell
   cmd /c mklink /J "shorts\<new-short-name>\node_modules" "wren-pillars-short\node_modules"
   ```
3. Follow the 5-phase workflow in `skills/ricks-3d-toon-shorts/references/01_WORKFLOW.md`:
   - **Phase 1:** Audio & Story Script (8-beat loop formula, Kaggle Qwen3-TTS).
   - **Phase 2:** Set & Solids (`solids.ts`, `set.ts`).
   - **Phase 3:** Cast & Blocking (`stage.ts`, `takes.ts`).
   - **Phase 4:** Gates & Review Stills (`run_gates.mjs`, `sheet.py`, `sbs.py`).
   - **Phase 5:** Sound Design & Final Render (`build_soundtrack.py`, `npm run render`, `short_qa.py`).
