# 05 — Specialized Agent Roles & Handoff Contracts

To prevent chaotic cross-contamination and rushed errors, production is divided into **five distinct single-responsibility roles**. Each role has an explicit task brief, required inputs, output artifacts, and verification commands.

---

## 1. Role 1: Story & Fact-Check Producer

- **Responsibility:** Research verified historical/scientific events, write the 8-beat paradox script, and ensure the seamless loop connector functions acoustically and grammatically.
- **Required Inputs:** User topic brief or historical event.
- **Execution Rules:**
  - Follow `02_STORY_FORMULA.md`.
  - Zero historical hallucinations; cite primary dates, numbers, and locations.
  - Beat 1 hooks within the first 6 words. Beat 8 ends on an open connector flowing into Beat 1.
  - Duration must fall strictly between `38.0 s` and `45.0 s`.
- **Output Artifacts:**
  - `script.json` (lines, emotions, prosody weights, gap timings).
- **Handoff Verification Command:**
  ```powershell
  C:\Users\Admin\.faceless-shorts\venv\Scripts\python.exe engine/tools/voice_align.py
  ```
  *Must generate `data/lines.json` with duration between 38.0s and 45.0s and 0 errors.*

---

## 2. Role 2: Art, Cast & Set Architect

- **Responsibility:** Select 3D environment kit, position static architecture and props, configure physical colliders, and dress the cast in period-accurate costumes.
- **Required Inputs:** `script.json`, `library/characters/`, `library/environments/`.
- **Execution Rules:**
  - Follow `04_SHAPE_GUIDE.md` and select costumes from `engine/chars/charparts.ts`.
  - Define `floorY` explicitly (e.g. `0.00` or `0.85`).
  - Every counter, wall, railing, and table must have a precise `SolidBox` in `solids.ts`.
- **Output Artifacts:**
  - `set.ts` (3D scene mesh assembly).
  - `solids.ts` (AABB bounding boxes).
  - `look.ts` (Lighting overrides).
- **Handoff Verification Command:**
  ```powershell
  # Check that set.ts and solids.ts compile cleanly
  node wren-pillars-short/node_modules/typescript/lib/tsc.js --noEmit
  ```

---

## 3. Role 3: Director & Cinematographer

- **Responsibility:** Stage character blocking across all 8 shots and define 8 visually distinct camera takes with continuous motivated motion.
- **Required Inputs:** `data/lines.json`, `set.ts`, `solids.ts`.
- **Execution Rules:**
  - Follow `03_CAMERA_GRAMMAR.md`.
  - Maintain the 180° axis of action in dialogue.
  - Frame 0 and Frame TOTAL must lock to `LOOP_CAM_POS` and `LOOP_CAM_LOOK`.
  - Zero dead static holds $\ge 1.5\text{ s}$ (45 frames).
  - Apply `liveRigTransform()` (breathing, posture sway), `saccadeAt()` eye darts, and `voice_env.json` lip-sync.
- **Output Artifacts:**
  - `stage.ts` (character coordinates, expressions, props, gags).
  - `takes.ts` (8 camera definitions, DoF rules, focal lengths).
- **Handoff Verification Command:**
  ```powershell
  npm run build
  ```

---

## 4. Role 4: Audio & Sound Engineer

- **Responsibility:** Design the sparse micro-Foley soundtrack, lock dialogue ducking, and master audio to EBU R128 standards.
- **Required Inputs:** `data/lines.json`, `data/words.json`, `data/voice.wav`.
- **Execution Rules:**
  - Enforce sparse audio: $\ge 65\%$ of runtime free of melodic music (Voice-to-stereo margin $\ge 20\text{ dB}$).
  - Melodic pad only during Beat 5/6 `"You see,"` explanation beat.
  - Lock scene-matched Foley cues to exact word timestamps.
- **Output Artifacts:**
  - `audio/build_soundtrack.py`
  - `data/mix.wav`
- **Handoff Verification Command:**
  ```powershell
  C:\Users\Admin\.faceless-shorts\venv\Scripts\python.exe audio/build_soundtrack.py
  ```
  *Must verify Voice-to-Bed margin >= 20 dB and master to -14.0 LUFS.*

---

## 5. Role 5: QA & Gatekeeper

- **Responsibility:** Execute automated mathematical collision and framing checks, generate contact sheets, and perform visual comparator review against gold benchmarks before releasing the final MP4.
- **Required Inputs:** Compiled project bundle, `solids.ts`, `stage.ts`, `takes.ts`.
- **Execution Rules:**
  - Run `engine/check/gates.ts`.
  - Render keyframe stills and compile contact sheet via `sheet.py`.
  - Run side-by-side comparison via `sbs.py` against `shorts/wren-pillars-short/`.
- **Output Artifacts:**
  - `review/scorecard.txt`
  - `review/sheet.jpg`
  - `review/sbs_*.jpg`
  - `renders/out.mp4`
  - `review/qa/report.md`
- **Handoff Verification Command:**
  ```powershell
  # 1. Run Gatekeeper
  node tools/check_gates.mjs
  # 2. Render contact sheet
  C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe engine/tools/sheet.py review/sheet.jpg 20 10
  # 3. Render video (throttled to 2 threads)
  node tools/capture.mjs video renders/out.mp4
  # 4. Final Video QA
  C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe engine/tools/short_qa.py renders/out.mp4 review/qa data/shots.json
  ```
