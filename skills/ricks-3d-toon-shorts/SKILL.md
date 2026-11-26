---
name: ricks-3d-toon-shorts
description: Build viral 30-50s seamless-looping vertical animated shorts in the @ricksclips3000 "2D period-dressed bean-head cartoon characters inside a rich inked 3D world" style, 100% in local code ($0, zero AI video generators). Features a shared engine (engine/), thin declarative short configs, automated mathematical logic & framing gates (gates.ts), visual comparator (sbs.py & sheet.py), locked single-narrator Colab VoiceStudio/ElevenLabs/Kokoro voiceover, and 3-Act story lighting.
---

# Ricks-Style 3D Toon Shorts Skill (`ricks-3d-toon-shorts` v3)

Build complete vertical looping story shorts (`1080x1920` at `30 fps`) where **lively, period-dressed 2D cartoon characters** (superellipse bean heads, historical costumes, syllable lip-sync, rising purple rage gags, plum outlines, `3.5 HH` proportions) act inside a **hand-painted, black-ink-outlined 3D Three.js world** with 3-Act story lighting (`Day` -> `Night-Blue Blueprint Cutaway` -> `Golden Sunset`), locked expressive single-narrator voiceover, sparse diegetic micro-Foley mastered to `-14.0 LUFS`, and a **100% seamless verbal + visual loop** from the final frame back into Frame `0`.

---

## 1. Architectural Foundation: Shared Engine + Thin Per-Video Configs

Never copy or rewrite 30–50 KB engine files (`toon.ts`, `world.ts`, `props3d.ts`, `cast.ts`, `main.ts`) for every new short!
All core rendering, postprocessing, puppet rigging, parametric kits, and camera math live in **`engine/`**:

- **Core Engine (`engine/`)**:
  - `engine/core/`: `clock.ts` (deterministic timing & spring math), `solids.ts` (AABB bounding math), `staging.ts` (continuous breathing, facing, ground clamping).
  - `engine/camera/`: `camera.ts` (solveCamera, cameraDrift, pushK, dolly), `takes_api.ts` (declarative shot builder API).
  - `engine/chars/`: `charparts.ts` (24+ costumes, 15+ articulated props, 14 FX cards), `rig.ts` (puppet rig with voice envelope syllable lip-sync).
  - `engine/look/`: `lights.ts`, `grade.ts`, `ink.ts`, `shade.ts`, `paint.ts`, `cardshade.ts`, `lensblur.ts`, `captions.ts`, `sky_rig.ts`, `renderer.ts`.
  - `engine/kits/`: `geometry.ts`, `props3d.ts`, `town_hall/`, `street_1930s/`, `grocery_store/`, `bank_interior/`.
  - `engine/check/`: `check_logic.ts` (collisions, grounding, dead holds), `check_framing.ts` (3D->2D NDC projection, headroom, edge clipping, occlusion), `gates.ts` (hard CI runner).
  - `engine/tools/`: `voice_align.py` (locked single narrator + prosody), `capture.mjs` (low-CPU throttled runner), `sheet.py` (contact sheets), `sbs.py` (side-by-side comparator), `short_qa.py` (audio LUFS & loop seam).

- **Thin Per-Short Project (`shorts/<short-id>/` based on `templates/_template/`)**:
  - `VERSION`: tracks build versions (`v1`, `v2`, `v3`... never overwrite previous versions).
  - `ENGINE`: relative path to `../../engine`.
  - `script.json`: 8-beat script with verified historical facts, emotion tags, and prosody parameters.
  - `timeline.ts`: audio-aligned line timings and frame numbers derived from `data/lines.json`.
  - `look.ts`: 3-Act lighting preset overrides.
  - `set.ts`: 3D environment kit selection and custom prop placement.
  - `solids.ts`: physical bounding boxes for walls, tables, and counters.
  - `stage.ts`: cast placement, poses, props, and micro-acting per shot.
  - `takes.ts`: 8 visually distinct camera shots with motivated motion.

---

## 2. Mandatory Windows Environment Paths

Always use these exact Python and Node environments:
- **TTS Synthesis & Whisper Alignment (`voice_align.py`, `build_soundtrack.py`):**
  `C:\Users\Admin\.faceless-shorts\venv\Scripts\python.exe`
- **PIL Tools, Frame QA, Contact Sheets & Gates (`sheet.py`, `sbs.py`, `short_qa.py`):**
  `C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe`
  *(Never import scipy inside Python 3.12; always keep scipy/faster_whisper in `.faceless-shorts\venv`)*
- **WebGL Build & Capture:**
  `npm run build` (`esbuild`) + `node tools/capture.mjs` (headless Chrome ANGLE WebGL with `-threads 2`).

---

## 3. Strict 5-Phase Gated Production Workflow

Every short MUST be built step-by-step through isolated single-responsibility phases with human approval checkpoints:

1. **Phase 1: Story & Fact-Check Producer**
   - Follow `references/02_STORY_FORMULA.md`.
   - Verified facts only (no hallucinations). 8 beats, 38–48 seconds total duration.
   - Paradox hook in first 6 words (`0.00s`). Loop connector at Beat 8 flowing grammatically into Beat 1.
   - Run `tools/voice_align.py` to generate `data/voice.wav`, `data/words.json`, `data/lines.json`, and `data/voice_env.json`.
   - **GATE 1:** User reviews and approves script duration, voice tone, and loop connector.

2. **Phase 2: Art, Cast & Set Architect**
   - Follow `references/04_SHAPE_GUIDE.md` and select assets from `library/`.
   - Write `set.ts` and define physical bounds in `solids.ts`.
   - Ensure `floorY` is strictly adhered to for character grounding.
   - **GATE 2:** User reviews environment layout and collider bounds.

3. **Phase 3: Director & Cinematographer**
   - Follow `references/03_CAMERA_GRAMMAR.md`.
   - Write `stage.ts` and `takes.ts`.
   - 8 visually distinct camera framings. Every shot has continuous motivated movement (zero static holds > 1.5s).
   - Character micro-acting: `saccadeAt`, `idleAlive`, `talk` lip-sync from `voice_env.json`.
   - **Grounded Anchor Law:** Rig canvas MUST be `600 x 1000` with `sole = 975` translated so `y = 0.0` is true floor. Background ridges sit at $Z \le -5.0$ with bottom skirts below camera frustum.
   - **GATE 3:** Verify TypeScript compilation (`tsc --noEmit`).

4. **Phase 4: Automated Gatekeeper & "Eyes" Verification**
   - Follow `references/06_CHECKS.md`.
   - Run `preflight_check.py` and `gates.ts` to mathematically verify:
     - 0 solid collisions
     - 0 grounding errors (`|y - floorY| <= 0.035m`)
     - 0 static holds > 1.5s
     - Pacing check: $3.2 \le \text{WPS} \le 3.8$, audio duration $32\text{s} - 45\text{s}$.
     - 100% framing pass (headroom `ndcY <= 0.90`, edge safety `[-0.94, +0.94]`, caption zone clearance `faceCenter.ndcY >= -0.35`, zero prop face occlusions).
   - Render keyframe stills and contact sheet (`sheet.py`).
   - Run `sbs.py` to compare against `shorts/wren-pillars-short/` gold benchmark.
   - **GATE 4:** User reviews side-by-side comparison and scorecard table before final render.

5. **Phase 5: Sound Design & Final Render**
   - Build audio soundtrack (`audio/build_soundtrack.py`):
     - Sparse audio: `>= 65%` of video free of melodic music (Voice-to-stereo margin `>= 20 dB`).
     - Soft pad only on `"You see,"` explanation beat.
     - Scene-matched micro-Foley locked to exact word frames.
   - Render final MP4 via `node tools/capture.mjs video renders/out.mp4` (`-threads 2`).
   - Verify final video via `short_qa.py` (`-14.0 LUFS`, 0 frozen spans, clean loop seam delta `<= 12.0`).

---

## 4. Headroom Token Reduction for Agent Workflows

When developing or iterating with OpenCode or Claude Code:
- Wrap your agent session to intercept verbose tool outputs and logs:
  ```powershell
  headroom wrap opencode -- "task"
  ```
- Headroom proxy (`http://127.0.0.1:8787`) compresses incoming tool outputs, file reads, and logs by 20–57% using AST pruning and CCR (Compress-Cache-Retrieve via `headroom_retrieve`).

---

## 5. Reference Library & Documentation Map

- **`RULEBOOK.md`**: Measured empirical metrics, mathematical thresholds, and quality laws.
- **`WEAK_MODEL_PLAYBOOK.md`**: Step-by-step foolproof guide for weaker/fast models with copy-paste recipes and the 5 critical failure traps.
- **`references/01_WORKFLOW.md`**: Detailed step-by-step production handbook.
- **`references/02_STORY_FORMULA.md`**: 8-beat script structure, word counts, and seamless loop engineering.
- **`references/03_CAMERA_GRAMMAR.md`**: Shot sizes, angles, headroom, 180° rule, and motivated motion.
- **`references/04_SHAPE_GUIDE.md`**: Measurable character proportions, limb strokes, ink widths, safe zones.
- **`references/05_AGENT_TEAM.md`**: Persona prompts and handoff schemas for each production role.
- **`references/06_CHECKS.md`**: Automated logic/framing gates and QA inspection checklist.
- **`references/07_LIGHTING_PRESETS.md`**: 3-Act lighting recipes and shader parameters.
- **`library/`**: Persistent catalog of characters (`library/characters/`) and sets (`library/environments/`).
