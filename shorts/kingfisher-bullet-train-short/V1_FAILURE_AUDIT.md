# `kingfisher-bullet-train-short` v1 — Frame-by-Frame Failure Audit & v2 Fix Plan

**Video Audited:** `shorts/kingfisher-bullet-train-short/renders/v1.mp4` (`1080x1920 @ 30 fps`, `1481 frames`, `49.39 s`)  
**Audit Sheets Generated:** `review/v1_audit_sheet_1.jpg` (`0.0s–23.1s`) & `review/v1_audit_sheet_2.jpg` (`24.6s–47.7s`)  
**Reference Kit Inspected:** `C:\Users\Admin\Downloads\Compressed\Ricks Clips's Workflow by NextStepYT-20261126T112109Z-1-001\Ricks Clips_s Workflow by NextStepYT`

---

## 1. Root Causes of the 5 Core Failures

### Issue 1: Every Character's Feet Are Sunk / Cropped Off
- **What `v1.mp4` shows:** Across Shots 1, 2, 3, 4, 6, and 8, every character's lower shins, ankles, and boots are cut off at the floor, surrounded by a pale white rectangular mat.
- **Exact Code Bug (`src/cast.ts` vs `src/toon.ts`):**
  - `toon.ts` (`drawCharacter`, line 388) draws characters in a **`600 x 1000`** logical coordinate space with **`sole = 975`**.
  - `src/cast.ts` created `Actor` on a **`480 x 760`** canvas (`k = 1.0`), which **cropped off `y = 760..975`** (the entire lower legs and feet!) and used a wrong `FOOT_LOCAL_Y = (760/2 - 690) * SU`.
  - Additionally, `shadow` and `contact` planes used `MultiplyBlending` on `NOINK` inside a `HalfFloatType` `EffectComposer`, rendering as bright white rectangles under characters instead of soft dark shadows.
- **v2 Fix:**
  - Match `wren-pillars-short/src/cast.ts` & `SKILL.md`: render characters onto a **`600 x 1000`** (or `1200 x 2000` with `k = 2`) canvas, use `PlaneGeometry(600 * SU, 1000 * SU)` translated by `g.translate(0, (975 - 500) * SU, 0)` so `sole = 975` sits at exact local `y = 0.0`, and set `mat.alphaTest = 0.5`.
  - Replace the white-backed `MultiplyBlending` shadow/contact planes with proper **alpha-transparent** radial dark ovals (`rgba(20, 16, 28, 0.45)` -> `rgba(20, 16, 28, 0)`).

### Issue 2: Scene Elements Misplaced & Unnecessary Camera/Object Movement
- **Shot-by-Shot Frame Audit (`v1_audit_sheet_1.jpg` & `v1_audit_sheet_2.jpg`):**
  - **Shot 1 (`0.0s–3.1s`, Hook):** The 500 Series train is parked too far back behind the platform, and the engineer stands alone on a wide grey tile floor. *Fix:* Bring the sleek 500 Series tapered nose into dramatic 3/4 foreground/midground hero framing right beside the platform edge.
  - **Shot 2 (`4.6s–9.2s`, Chaos):** A giant green `SphereGeometry` hill sits like a green blob behind the tunnel portal; the blunt train rockets straight across and clips into the right edge while `"400m TUNNEL BOOM"` collides visually with the shockwave ring. *Fix:* Build proper layered mountain ridge geometry, frame the tunnel exit + emerging blunt nose cleanly, and keep the shockwave rings centered at the tunnel mouth.
  - **Shot 3 (`10.8s–15.4s`, Mockery):** The chabudai table overlaps the resident's torso/legs, and the **entire camera jitters continuously** (`Math.sin(f * 2.4) * 0.014`), making the whole frame wobble unnaturally. *Fix:* Remove continuous camera jitter; keep the camera steady/smoothly pushing in while *only* the window panes and teacup rattle on the table beside (not overlapping) the resident.
  - **Shot 4 (`16.9s–21.5s`, Stakes):** Both engineers stand in front of an empty white wall below a huge `"70 dB LIMIT"` gauge while the drafting desk & miniature train sit *hidden behind their heads*. *Fix:* Stage the engineers around/beside an angled foreground/midground drafting table with visible blueprints & train model, with the 70 dB gauge mounted cleanly on the upper wall.
  - **Shot 5 (`23.1s–29.2s`, Pivot X-Ray):** The dark-blue cutaway tunnel shell blends into the dark-blue background, so it reads as a floating orange ball turning into a red oval in front of a train nose. *Fix:* Give the cutaway tunnel bright cyan/white architectural cross-section edges, ribbed tunnel rings, and visible airflow streamlines so the "plunger compressing air inside a narrow tube" physics is unmistakable.
  - **Shot 6 (`30.8s–36.9s`, Twist):** At `30.8s` the diving kingfisher overlaps Eiji's hat; the background trees look like stacked green cones; at `33.8s` the bird plunges next to a bright green cylinder lily pad. *Fix:* Place Eiji on the left dock with clear separation (`>= 0.5m` screen space) from the right-side dive zone, add natural pond reeds/ripples, and use cleaner tree silhouettes.
  - **Shot 7 (`38.5s–43.1s`, Payoff):** The wireframe cone sits around the nose, then the train's flat white side panel fills the middle of the frame (`41.5s–43.1s`). *Fix:* Track **with** the tapered 500 Series nose in 3/4 profile so the sleek kingfisher beak + glowing cyan laminar airflow ribbons stay the hero subject for the entire shot.
  - **Shot 8 (`44.6s–47.7s`, Loop):** Mt. Fuji's white peak sits directly behind `"15% LESS ELECTRICITY"` and `"WHISPER QUIET"`, and `"WHISPER QUIET"` blocks the passing 500 Series train on the viaduct. Eiji is tiny at the bottom. *Fix:* Frame Mt. Fuji cleanly to one side, put the viaduct train unobstructed in mid-frame, and place a single clean badge (or top-corner badges) clear of the train and peak.

### Issue 3: Comic FX Elements Positioned Incorrectly
- **Shot 2 (`6.2s–7.7s`):** `fxBurst` spawns in mid-air over the side of the train's blue window stripe instead of at the tunnel mouth where the boom erupts.
- **Shot 3 (`10.8s–15.4s`):** `fxSquiggle` floats on the **far-left wall** (`sx - 0.62`), completely detached from the angry resident (`sx - 0.18`). *Fix:* Anchor `fxSquiggle` directly above/beside the resident's temple (`headTop + 0.12`).
- **Shot 6 (`33.8s–36.9s`):** The yellow sparkle star floats inside the **tree canopy** (`y = worldCenterY + 0.88`) instead of beside Eiji's face/hat. *Fix:* Anchor `fxSparkle` right beside Eiji's head (`x + 0.35, headY + 0.15`).
- **Shot 5 (`23.1s–29.2s`):** `"COMPRESSED AIR"` and `"SONIC BOOM!"` badges are tiny and disconnected from the pressure plug/detonation.

### Issue 4: Script Pacing Is Way Too Slow (`49.39 s` @ `2.67 wps`)
- **Measured `lines.json` Speeds:**
  - Line 1 (Hook): `3.20 wps` (`4.47s`) — hook drags instead of snapping in ~`3.0–3.4s`.
  - Line 3 (Mockery): **`2.47 wps`** (`6.10s`) — painfully slow.
  - Line 4 (Stakes): `2.69 wps` (`5.20s`).
  - Line 5 (Pivot): **`2.61 wps`** (`7.67s`).
  - Line 6 (Twist): **`2.35 wps`** (`7.67s`) — feels like slow motion.
  - Line 8 (Loop): **`2.45 wps`** (`4.50s`).
- **Why:** `atempo` was clamped to `[0.95, 1.05]`, which could not speed up `2.2 wps` Qwen3-TTS generations to the `@RicksClips3000` target.
- **v2 Fix:** Tighten the script slightly (~105–115 words) and target **`3.4–3.8 wps`** (as specified in `Ricks Clips_s Workflow/SKILL.md`: *"sized at about 3.7 words/s: 20s ≈ 75 words, 30s ≈ 110 words"*) for a punchy **30–34 second** total runtime.

### Issue 5: Inconsistent, Unnatural Voiceover Quality
- **Root Cause:** Changing `instruct` text and `torch.manual_seed(42 + idx * 10)` on every single line in Qwen3-TTS `CustomVoice` caused timbre, pitch, and acoustic shifts between lines, compounded by per-line RMS normalization and hard pause-cutting.
- **v2 Fix:**
  - Use **ElevenLabs** (a single steady, warm, authoritative narrator voice at `1.05–1.10x` speed, `45–55%` stability, exported dry without music) **OR** if using Qwen3-TTS, lock **one single consistent `instruct` + fixed seed** across all lines (or voice-clone from a single consistent reference clip) with zero hard-cut pause splicing.

---

## 2. Insights from `Ricks Clips_s Workflow by NextStepYT`

Inspected folder: `C:\Users\Admin\Downloads\Compressed\Ricks Clips's Workflow by NextStepYT-20261126T112109Z-1-001\Ricks Clips_s Workflow by NextStepYT`

| Asset / File | What It Contains | How It Directly Improves Our Shorts |
|---|---|---|
| **`SKILL.md`** | Complete production spec used for `"The Soldier Who Never Left"` (19.7s, 8 shots) | Confirms **3.7 words/s** pacing, **no captions unless requested** (captions in `v1` overlapped characters' torsos!), **600x1000** canvas with `sole = 975` at `y = 0`, and **50% (`-6 dB`)** gated-RMS music/SFX mix without pumping duckers. |
| **`cartoon-short-kit.zip`** | `engine/` (`roman.js`, `motion.js`, `main.js`, `paint.js`), `tools/` (`timing.py`, `render.mjs`, `sheet.py`, `finish.sh`), `example/soldier/` | `motion.js` provides `camFromKeys()` with Catmull-Rom paths, `easeOut` reveals/whips, and `idle(f, seed)` without camera jitter; `timing.py` aligns phrases cleanly without warping audio. |
| **`toon.ts` (54.5 KB)** | Extended Pen library (`hang, spear, point, up, wave, hip, belly, temple, lift, reach, cheek, shield, cross, thumb` + `snore, stubborn, squint`) | Gives far richer upper-body acting poses (e.g., `temple` + swirl for angry resident, `cheek` / `thumb` for wonder) instead of reusing `pointUp`/`cheer` everywhere. |
| **`Ricks Clips_s Reference/Ref-1.mp4 .. Ref-6.mp4`** | 6 real `@ricksclips3000` reference shorts | Direct visual/audio ground truth for hook snap (`< 3.5s`), camera speed, FX anchoring, and voice consistency. |
| **`AI Master Playbook v2 ... .pdf`** | Interactive producer workflow guide | Standardizes the 4-stage intake -> script -> look-check -> audio-mix pipeline. |

---

## 3. Concrete `v2` Action Checklist (Before Re-Rendering)
1. **Fix `src/cast.ts` character geometry:** Switch to `600x1000` canvas, `PlaneGeometry(600 * SU, 1000 * SU)` with `translate(0, (975 - 500) * SU, 0)`, `alphaTest = 0.5`, and true alpha-transparent radial shadow ovals (zero white mats!).
2. **Fix Voiceover & Pacing:** Re-record/synthesize in **one consistent voice** at **`3.5–3.7 wps`** (`~32–34s` total), no per-line `instruct` roulette, no hard-cut pause splicing.
3. **Fix Staging & FX Anchoring:**
   - Remove Shot 3 camera jitter; place table beside resident.
   - Anchor `fxBurst` at Shot 2 tunnel mouth, `fxSquiggle` at Shot 3 resident's head, `fxSparkle` beside Shot 6 Eiji's head.
   - Upgrade Shot 5 cutaway tunnel visibility (bright cyan ribs + streamlines) and Shot 7 tracking (follow the 500 Series nose in 3/4 view).
   - Clear Shot 8 viaduct & Mt. Fuji from sign overlaps.
4. **Update `tools/preflight_gates.mjs`:** Add checks for **character-to-prop occlusion** and **FX-to-anchor proximity** so misplaced effects and blocked props fail the gate automatically.
