# Foolproof Step-by-Step Guide for Weaker / Flash AI Models
**Target Models:** Google Antigravity (`Gemini 3.8 Flash` / Flash-Lite) & OpenCode Agents  
**Skill:** `ricks-3d-toon-shorts` (`2D Period Bean-Head Characters in an Inked 3D World`)

> **READ THIS ENTIRE FILE BEFORE WRITING CODE.**  
> Weaker/faster models fail when they improvise camera math, put loud nonstop music over narration, use flat monotone TTS, or draw plain stick-beans without period clothes. Follow every step and table below **literally** and run `lint_project.py` at the end—your output will match a top-tier frontier agent every single time.

---

## 0. Exact Machine Paths (Windows — Never Guess Commands!)

On this computer, **two** Python environments exist. Always invoke them by full path:

| Task | Exact Python Binary | Why |
|---|---|---|
| **Voiceover (`voice_align.py`) & Audio Mix (`build_soundtrack.py`)** | `C:\Users\Admin\.faceless-shorts\venv\Scripts\python.exe` | Has `kokoro-onnx`, `faster-whisper`, `numpy 2.5`, `scipy 1.18`. |
| **Visual QA (`short_qa.py`) & Project Linter (`lint_project.py`)** | `C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe` | Has `Pillow (PIL)`. **Warning:** Do NOT import `scipy` in Python 3.12 (`numpy 1.26` conflict); use `venv` for `scipy`! |
| **3D Bundler & WebGL Capture** | `npm run check`, `node tools/capture.mjs stills ...`, `npm run render` | Uses `esbuild` (`0.3s`, `1.5 MB`) + Chrome ANGLE GPU (`C:/Program Files/Google/Chrome/Application/chrome.exe`). **Never** use Remotion webpack (copies 1.3 GB to `%TEMP%` and crashes `C:`). |

**Fastest way to start a new video project:**
Copy `C:\Users\Admin\Videos\faceless-shorts-skill\skills\ricks-3d-toon-shorts\templates\short-starter` to `C:\Users\Admin\Videos\faceless-shorts-skill\shorts\<new-short-name>`, reuse `node_modules` (or run `npm install`), and edit:
1. `script.json` (the 8-beat story & emotional voice recipe)
2. `index.html` (<title> matching script.json title)
3. `src/anim.ts` (import ready-made springImpulse, idleAlive, saccadeAt, applyBuoyancy)
4. `src/toon.ts` (pick from 12+ multi-era outfits & 15+ articulated props)
5. `src/props3d.ts` + `src/world.ts` (assemble from 16+ parametric 3D set pieces)
6. `src/story.ts` + `src/cast.ts` (your 8-shot camera angles & character micro-acting)
7. `audio/build_soundtrack.py` (sparse pad + scene-specific micro-Foley cues)

---

## 1. Script Rules: Instant Hook, Crystal-Clear Stakes & Seamless Loop

Weaker models often write boring openings, confusing idioms, and dead endings. Follow these **4 iron rules**:

1. **First 6 Words = Paradox Hook (`0.00 s`):**
   - **BAD:** *"In 1689, Sir Christopher Wren built a town hall in England..."* (Viewer swipes away!)
   - **GOOD:** *"He secretly left a two-inch gap at the top of every pillar holding up this town hall."*
2. **Never Use Vague Idioms for Stakes:**
   - **BAD:** *"He loses the fight and builds columns."* (Sounds like a fistfight—confusing!)
   - **GOOD:** *"So the council refuses to pay the architect a single penny until he builds four stone columns down the middle."* (Concrete money/survival stakes + visual prop: coin pouch!)
3. **The `"You see,"` Mechanism Pivot (Beat 6):**
   - Explain the physical mechanism in plain spoken English using an everyday analogy (*"angled into the outer stone walls like an arch"*), paired with **Night-Blue (`"night"`) lighting** + glowing HDR arrows.
4. **Seamless Verbal Loop (Last Line $\rightarrow$ First Line):**
   - **NEVER** end the last line with a full stop (`"."`) or an outro. End with an **unfinished connector clause** (`"...just because"`, `"...wondering why"`, `"...right before"`) that flows grammatically into Line 1!
   - *Test it across the splice:*
     `"...and crowds still gather underneath just because"` **+** `"he secretly left a two-inch gap at the top of every pillar..."` $\rightarrow$ Reads as **one unbroken sentence**!
   - Set `"lead": 0.02` and `"outro": 0.06` in `script.json` so the loop gap is `< 0.10 s`.

---

## 2. Expressive Voiceover Recipe (Never Plain Monotone TTS!)

Measured on `@ricksclips3000`: the narrator spans **`13+ semitones` of pitch** and **`11–12 dB` of dynamic intensity**, shifting vocal energy per scene!

In `script.json`, **every line** MUST set `emotion`, `voices` (blending Kokoro `(510,1,256)` style vectors!), `speed`, `pitch_semi`, and `gain_db` from this exact lookup table:

| Beat / Scene Moment | `emotion` | `voices` Blend | `speed` | `pitch_semi` | `gain_db` |
|---|---|---|---|---|---|
| **1. Conspiratorial / Urgent Hook** | `"urgent_hook"` | `{"am_puck": 0.55, "am_michael": 0.45}` | `1.18` | `+1.1` | `+1.2` |
| **2. Brisk Setup $\rightarrow$ Alarm** | `"rising_tension"` | `{"am_michael": 0.65, "am_puck": 0.35}` | `1.24` | `+0.6` | `+0.4` |
| **3. Angry Boss / Mockery Quote** | `"character_shout"` | `{"am_fenrir": 0.60, "am_puck": 0.40}` | `1.20` | `+2.2` | `+2.0` |
| **4. Ultimatum / Sly Compliance** | `"ultimatum_sly"` | `{"am_michael": 0.70, "am_puck": 0.30}` | `1.22` | `+0.4` | `+0.3` |
| **5. Crowd Action / Mock Triumph** | `"mock_triumph"` | `{"am_puck": 0.50, "am_michael": 0.50}` | `1.24` | `+1.3` | `+1.0` |
| **6. `"You see,"` Mechanism Reveal** | `"intimate_reveal"` | `{"am_michael": 0.75, "am_echo": 0.25}` | `1.14` | `-0.7` | `-0.3` |
| **7. Secret Trick / Punch** | `"sly_punch"` | `{"am_puck": 0.45, "am_michael": 0.55}` | `1.16` | `+0.8` | `+0.9` |
| **8. Seamless Loop Connector** | `"loop_connector"` | `{"am_puck": 0.55, "am_michael": 0.45}` | `1.19` | `+1.2` | `+1.0` |

Run `voice_align.py` — it automatically outputs:
- `data/voice.wav` (48 kHz studio-dry expressive narration)
- `data/words.json` & `data/words.txt` (exact frame `f` and `[s, e]` of every word)
- `data/voice_env.json` (30 fps amplitude array `0.0..1.0`, shifted 1 frame early for character lip-sync!)

> **ZERO-ECHO VOICE RULE (CRITICAL):**
> - **NEVER** use an STFT phase vocoder (`signal.stft` / `istft`) or mix a dry high-passed copy over a pitch-shifted voice — STFT windows smear speech transients over 40 ms and dry-blending creates a metallic slapback echo!
> - Always use `voice_align.py`'s **single-pass polyphase resampling** (`kokoro_speed = speed / pitch_factor`, then `scipy.signal.resample_poly`), and keep the primary speaker weight `>= 0.88` (e.g. `{"am_michael": 0.90, "am_puck": 0.10}` for narrator, `{"am_fenrir": 0.92, "am_michael": 0.08}` for booming character quotes) so two voices never chorus against each other!

---

## 3. Sound Design Law: NO Excessive Music! Use Micro-Foley!

> **CRITICAL MISTAKE WEAKER MODELS MAKE:** Putting a loud, repetitive melody/march under the whole video.  
> **MEASURED `@ricksclips3000` TRUTH:** Stereo music sits **`25–30 dB` below the voice**, and **`65%–95%` of the video has ZERO melodic music!**

Follow this exact audio architecture in `audio/build_soundtrack.py`:
1. **Silence Melodic Music for `>= 65%` of the Video:**
   - **Hook (Beat 1):** At most 1–2 single dry pizzicato/vibe notes (`gain 0.18`). NO loop beat!
   - **Conflict / Outburst / Ultimatum (Beats 2–4):** **ZERO music!** Let footsteps, creaks, steam hisses, and coin jingles breathe in clean stone-room air!
   - **`"You see,"` Explanation (Beat 6):** This is the **ONLY** place for a warm, low-passed atmospheric pad (`I.pad(..., warm=680)` at **`-22 LU` below voice**—barely felt underneath!).
   - **Payoff & Loop Tail (Beats 7–8):** **ZERO music!** End completely dry with faint courtyard air/birds so the loop into Frame 0 has **zero music seam**!
2. **Lock Small Realistic Foley Sounds to Exact Word Timestamps (`data/words.txt`):**
   - Walking in $\rightarrow$ 4–5 quiet `stroll_step()` heels (`0.33s` apart)
   - Looking at danger $\rightarrow$ `creak()` + subtle low `sub_tension_drop()` (`66 -> 40 Hz`, below voice frequencies!)
   - Boss gets mad $\rightarrow$ `steam_kettle_hiss()` + `cane_stamp`
   - Money / bribery / refusal $\rightarrow$ `coin_pouch_jingle()` + `clink(4600 Hz)`
   - Building / fixing $\rightarrow$ `stone_slide_lock()` or `hammer_hit()`
   - Modern crowd $\rightarrow$ `camera_shutter()` double click!

---

## 4. Character Costumes & Lively Micro-Acting Cookbook

Never draw generic blank ovals with 3 dots! Every character in `src/toon.ts` MUST wear **era-specific layered clothing** and perform **continuous micro-acting**:

### A. Era Costume Checklist (Pick 3–4 Details Per Character)
- **1600s–1700s (e.g. Wren / Mayor):** Cascading curled side-wigs (`drawWigBehind`), white lace cravat, waistcoats, wide gold cuffs, pocket-watch chain (`pocketChain: true`), ermine-spotted fur lapels (`ermineFur: true`), gold livery collar, cane or parchment scroll.
- **1800s / Industrial / Western:** Bowler or striped engineer cap, temple hair patches, bowtie, double-breasted vest + pocket-watch chain, walking cane or wrench.
- **Ancient / Medieval:** Riveted brigandine armor dots (grid of tiny gold/silver studs clipped to torso), waist sash/belt with buckle, crested helmet, beard collar.
- **Modern (Scientists / Police / Tourists):** Striped necktie or hoodie, crossbody DSLR camera strap (`cameraStrap: true`), baseball cap, held stopwatch or smartphone (`prop: "phone"`).

### B. 5 Mandatory Micro-Animations (`src/toon.ts` + `src/cast.ts`)
1. **NO Goofy White Circle "South Park" Eyes!** Use sharp black `dot`, `lid`, or `slit` pupils + steep V-angled brows (`[7, -4]`) + rectangular gridded `teeth` (`drawTeethBox`) for rage/shock!
2. **Real Syllable Lip-Sync (`talk: talkAt(f)`):** Whenever a character speaks a quoted line (e.g. Beat 3), pass `talk: q(vTalk, 16)` from `voice_env.json`. `drawMouth()` cycles `oval` $\rightarrow$ `teeth` $\rightarrow$ `open D with tongue` on ones AND bobs the head `±3.5°`!
3. **Progressive Visual Gags (Never 1-Frame Snaps):** For *"his face goes purple"*, animate `purpleLevel: clamp01((t - t0) / 0.65)` so purple rises like liquid from chin to crown over `~20 frames`, then spawn `fxSteam` at `±45°` from the temples!
4. **Asymmetric Poses & Eye-Dart Saccades:** Put one hand on the hip (`armHipL: true`) and shift `look` (`-0.7` $\rightarrow$ `+0.2`) across sub-beats so characters glance around intelligently.
5. **Background Secondary Action:** While two characters argue, have stonemasons/workers actively swinging a mallet (`propAmt: Math.abs(Math.sin(t * 8))`) or tourists snapping a `fxCameraFlash`!

---

## 5. Safe Camera Framing & Seamless Visual Loop Math

Use this exact coordinate cheat-sheet in `src/story.ts` (for characters standing at `y = 0`, height `2.15 m`, head center `y ≈ 1.62 m`):

| Shot Type | Camera Distance `|pos.z - char.z|` | `pos.y` | `look.y` | `fov` | Why It Never Clips |
|---|---|---|---|---|---|
| **Waist-Up Medium Shot (Single)** | **`3.2 – 3.8 m`** | `1.58 m` | `1.48 m` | `37–39` | Head sits in top third (`y ~ 600 px`); captions at `y = 1335 px` land cleanly over the coat, NEVER covering the face! |
| **Two-Shot (2 Characters at `x = ±0.75`)** | **`4.7 – 5.3 m`** | `1.60 m` | `1.48 m` | `41–43` | Both characters + wigs/props stay 100% inside the 9:16 frame edges! |
| **Full-Room Wide Shot** | **`6.5 – 8.5 m`** | `1.7 – 2.4 m` | `1.8 – 2.3 m` | `43–46` | Shows architecture + ground contact shadows (`cInf = 0`, sharp). |
| **Macro Object Close-Up (e.g. 2-In Gap)** | **`2.4 – 2.7 m`** | `object.y - 0.08` | `object.y` | `36–38` | Keeps callout badges (`w = 0.50`) safely inside `x` margins with strong `cInf = 15` bokeh! |

### Seamless Visual Loop Pattern (`story.ts` — Copy This Exactly!)
1. Define one shared constant anchor:
   ```ts
   export const LOOP_CAM_POS: V3 = [1.62, 4.06, -4.35];
   export const LOOP_CAM_LOOK: V3 = [0.12, 4.16, -1.8];
   export const LOOP_CAM_FOV = 37;
   ```
2. Start **Shot 1 (`f = 0`)** at `LOOP_CAM_POS` / `LOOP_CAM_LOOK` / `LOOP_CAM_FOV`.
3. End **Shot 8 (`f = TOTAL - 52 .. TOTAL`)** with `S8loop` gliding smoothly via `glide((f - fStart) / 52)` back to `LOOP_CAM_POS` / `LOOP_CAM_LOOK` / `LOOP_CAM_FOV` AND crossfading (`LOOP_XFADE_START = TOTAL - 18`) into Shot 1 (`frameOverride: 0`)!

---

## 6. Mandatory 5-Command Verification Gate (Run Every Time!)

Never deliver a video until **all five** commands succeed with zero errors:

```powershell
# 1. Compile TypeScript + verify WebGL boot & zero console errors
npm run check

# 2. Automated Fast Preflight Sanity Check (2 seconds)
C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe tools/preflight_check.py .

# 3. Render test stills of every shot AND inspect every JPEG visually with your Read tool!
node tools/capture.mjs stills review/check_ "0,100,295,355,450,630,800,980,1118,1184"

# 4. Render full 1080x1920 30fps MP4
npm run render

# 5. Run BOTH the 30fps frame auditor AND the Weak-Model Project Linter!
C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe tools/short_qa.py renders/<name>.mp4 review/qa data/shots.json
C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe tools/lint_project.py .
```
If `lint_project.py` prints `ALL LINT CHECKS PASSED (100% READY)!` and `short_qa.py` shows `black []`, `frozen spans >=12f []`, and `-14.0 LUFS`, your video is ready to ship!

---

## 7. The 5 Critical Production Traps & How to Avoid Them

Lessons derived directly from real production audits (e.g. `kingfisher-bullet-train-short`):

### Trap 1: Sunken / Amputated Feet (The 600×1000 Canvas Law)
- **The Bug:** Character boots and ankles sink into the floor or render as cut-off stumps surrounded by white rectangular blocks.
- **Why It Happens:** `toon.ts` draws characters in a `600 x 1000` logical canvas with `sole = 975`. If `cast.ts` creates canvas textures at `480 x 760`, pixels `y = 760..975` (the entire feet) are chopped off! Furthermore, using `MultiplyBlending` on `HalfFloatType` effect composer causes transparent edges to bloom white.
- **The Iron Fix:**
  ```ts
  export const SU = 0.00215;
  const BODY_GEO = (() => {
    const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU);
    g.translate(0, (975 - 500) * SU, 0); // sole = 975 sits at exact local y = 0.0!
    return g;
  })();
  ```
  And always use **alpha-transparent** dark radial gradients for contact shadows (never white multiply mats).

### Trap 2: Floating Scenery, Detached Trees & Flying Grass Slabs
- **The Bug:** Trees, rails, or platform slabs float in mid-air at 0:09 when the camera tilts, or background mountain ridges end abruptly revealing a void underneath.
- **The Iron Fix:**
  - All flat ground elements must have `y = 0.0` (or strictly match terrain height). Never set arbitrary positive `y = 0.4..1.6` on flat ground.
  - Background mountains and ridges must sit at $Z \le -5.0$ and their geometry base MUST extend well below the bottom of the camera frustum (e.g. `y = -2.0` to `-4.0`) so low camera angles or downward tilts never expose an empty horizon gap.

### Trap 3: Comic FX & Text Badges Drifting in Empty Space
- **The Bug:** Squiggles, frustration steam, or exclamation marks spawn 2 meters away on a background wall, or 3D text badges clip through the protagonist's body.
- **The Iron Fix:**
  - Dynamic FX must be anchored relative to the character rig's head: `headTop = charY + (975 - 180) * SU`.
  - Position badges and diagrams at $Z \approx 2.0 - 2.5$ with clear camera line-of-sight.

### Trap 4: Sluggish TTS Pacing (> 50s Video, < 2.65 WPS)
- **The Bug:** Narrator speaks too slowly, causing the short to drag for 55–60s and destroying viewer retention.
- **The Iron Fix:**
  - Script must be sized for **3.2 to 3.8 words/second** (~110–135 words for a 35–40s short).
  - Inter-sentence silence gaps must be clamped to **100–160 ms**.
  - If using Kokoro or Qwen3-TTS, apply tempo-stretch (`atempo=1.15..1.22`) if baseline speed is under 2.8 wps.

### Trap 5: Inconsistent Voice Timbre Across Lines
- **The Bug:** Voice tone, accent, or pitch shifts jarringly between shots.
- **The Iron Fix:**
  - In Qwen3-TTS: Lock a **single consistent `instruct` text** and **fixed random seed** across all 8 lines.
  - In Kokoro: Keep the primary base voice constant across all lines (e.g. `am_puck` or `am_michael` as the 60%+ anchor).

---

## 8. Token Reduction with Headroom Context Optimization

When developing, debugging, or running sub-agents (e.g. OpenCode, Claude Code):
- Intercepting large file reads, command outputs, and git diffs saves **20% to 57% tokens**.
- Launch OpenCode wrapped through Headroom:
  ```powershell
  headroom wrap opencode -- "continue work on shorts"
  ```
- Headroom proxy automatically runs on `http://127.0.0.1:8787` and enables lossless Compress-Cache-Retrieve (`headroom_retrieve` MCP tool).

---

## 9. The 60 FPS Schema Engine Guide (`shorts-engine/`)

When you want to create a fast, dynamic 60 FPS motion short driven purely by a JSON timeline without writing custom 3D scene code:

1. **Schema Definition (`schemas/timeline.schema.json`):**
   - Define your beats in `examples/<my_story>.json` with `spoken_text`, `emphasis_words`, `avatar_state` (`neutral`, `pointing`, `skeptical`, `shocked`, `hyped`, `facepalm`), `camera_action` (`slow_zoom_in`, `punch_in_130`, `pan_left`, `screen_shake`, `whip_pan`), `visual_overlay` (3D props), and `sfx_trigger` (`whoosh`, `pop`, `impact`, `riser`, `ding`, `glitch`).
2. **Generate Procedural SFX:**
   ```powershell
   C:\Users\Admin\.faceless-shorts\venv\Scripts\python.exe audio/sfx_triggers.py examples/<my_story>.json data/sfx_mix.wav
   ```
3. **Build & Render at 60 FPS:**
   ```powershell
   npm run check
   npm run stills
   npm run sheet
   npm run render
   ```
   Outputs a fluid `1080x1920` 60 FPS MP4 with 4 parallax Z-planes, spring physics, continuous noise camera drift, and 1-2 word burned-in kinetic subtitles!
