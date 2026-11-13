# 🔧 Full Pipeline Explanation

The **ricks-3d-toon-shorts** pipeline converts a written script into a rendered vertical video short in 5 sequential layers.

---

## Layer 1 — Script (`script.json`)

The script is a JSON file with metadata and an array of 8 lines (called a *beat sheet*).

### Structure

```json
{
  "title": "Short Title",
  "lead": 0.02,
  "gap": 0.08,
  "outro": 0.06,
  "loop": true,
  "sources": ["Historical source 1", "Historical source 2"],
  "lines": [
    {
      "id": 1,
      "beat": "hook",
      "light": "day",
      "emotion": "urgent_hook",
      "voices": { "am_michael": 0.90, "am_puck": 0.10 },
      "speed": 1.26,
      "pitch_semi": 1.0,
      "gain_db": 1.2,
      "gap": 0.10,
      "text": "The hook line goes here."
    }
  ]
}
```

### Beat Types

| Beat | Purpose | Lighting |
|------|---------|---------|
| `hook` | 6-word paradox that stops the scroll | day |
| `setting` | Historical context, rising tension | day |
| `rage` | Character outburst (shout) | day |
| `build` | Stakes escalate | day |
| `flight` | Action / consequence | day |
| `pivot` | "You see..." reveal setup | night |
| `reveal` | The twist / trick | golden |
| `loop_tail` | Grammatical connector → loops to line 1 | golden |

### Seamless Loop Rule

Line 8 must end on an open grammatical connector such that it flows into line 1 when the video loops:  
> `"...and that's the ridiculous reason why"` → `"France launched a sheep..."` ✅

---

## Layer 2 — Voice (`voice_align.py`)

**Tool:** `C:\Users\Admin\.faceless-shorts\venv\Scripts\python.exe tools/voice_align.py`

### What it does

1. Reads `script.json` lines
2. For each line, blends Kokoro voice vectors (e.g. `am_michael 90% + am_puck 10%`)
3. Applies `speed`, `pitch_semi` pitch shift, `gain_db` gain
4. Renders each line to a WAV segment
5. Concatenates segments with `gap` silence between lines
6. Outputs `data/voice.wav` (complete narration)
7. Runs **faster-whisper** forced alignment on `voice.wav`
8. Outputs `data/words.json` (word-level timestamps) and `data/lines.json` (line timestamps)
9. Outputs `data/voice_env.json` (phoneme envelope for lip-sync, matched to `story.ts` beats)

### Available Kokoro Voices

| Voice ID | Character |
|----------|----------|
| `am_michael` | Authoritative narrator (primary) |
| `am_puck` | Playful, lighter narrator |
| `am_fenrir` | Booming, dramatic (villains, shouts) |
| `am_echo` | Echoed, distant, mysterious |
| `am_onyx` | Deep, intimate (reveals) |

---

## Layer 3 — Audio (`build_soundtrack.py`)

**Tool:** `C:\Users\Admin\.faceless-shorts\venv\Scripts\python.exe tools/build_soundtrack.py`

### What it does

1. Loads `data/voice.wav` (from Layer 2)
2. Reads `data/cues.md` for music and Foley cue timings
3. **Music track**: Generates a sparse atmospheric pad — played only on the "You see" beat (~2 s), −22 LU under voice, silence everywhere else
4. **Foley track**: Generates scene-matched diegetic micro-SFX at exact word-frame positions (crowd cheers, fabric rustle, wood creak, etc.)
5. DSP chain per stem: EQ → compression → normalisation
6. Mixes all three stems with these loudness rules:
   - Voice/Bed margin ≥ 20 dB
   - Final mix: −14.0 LUFS integrated / ≤ −1.2 dBTP
7. Outputs:
   - `data/stem_voice.wav`
   - `data/stem_music.wav`
   - `data/stem_sfx.wav`
   - `data/mix.wav` (final mixed master)

### Audio Rules (Non-Negotiable)

- ≥ **65%** of the video timeline must be free of melodic background music
- Voice must always be **≥ 20 dB** louder than the music bed
- Never use "epic cinematic" music — only soft atmospheric pads, max 4 s duration
- Foley must be **diegetic** (scene-appropriate sounds, not music)

---

## Layer 4 — World / Scene (`npm run build`)

**Tool:** `npm run build` (esbuild) in the project directory

### Module Architecture

```
main.ts
├── world.ts         ← Scene geometry (ground, sky, architecture, props)
│   └── update(frame, shot) ← Per-frame state updates (balloon pos, lights, etc.)
├── cast.ts          ← Character rigs
│   ├── buildKing()
│   ├── buildDoctor()
│   ├── buildSheep()
│   └── updateCharacters(frame, shot, voiceEnv)
│       └── lipSync via voice_env.json phoneme envelopes
├── story.ts         ← Shot timeline
│   ├── SHOTS[]      ← Array of {startFrame, cam, target, fov}
│   └── tick(frame)  ← Returns current camera state
├── toon.ts          ← Toon-shading material factory
│   └── makeToonMat({color, outlineWidth, steps})
├── paint.ts         ← Procedural canvas textures (wood grain, stone, wool)
├── props3d.ts       ← Procedural 3D prop builders
├── captions.ts      ← Word-level caption burn-in from words.json
├── lights.ts        ← Per-shot lighting rigs (day/night/golden)
├── grade.ts         ← Post-processing passes (bloom, vignette, LUT)
├── ink.ts           ← Ink outline post effect
├── lensblur.ts      ← Bokeh DOF pass
├── shade.ts         ← Toon ramp GLSL helpers
└── cardshade.ts     ← Flat card background shader
```

### Shot System

Each shot is defined in `story.ts` as:

```typescript
{ startFrame: 0, endFrame: 85, cam: [x, y, z], target: [x, y, z], fov: 55 }
```

Shots map 1-to-1 with script lines. Shot 1 = Line 1, Shot 8 = Line 8.

The seamless loop is achieved by matching the camera position in the last frame (`endFrame`) to the opening position (`LOOP_CAM_POS` = `startFrame: 0`).

### Character Rig Pattern

Characters are built from procedural Three.js geometry (BoxGeometry, SphereGeometry, CylinderGeometry):

```typescript
// Example: sheep head
const head = new THREE.Mesh(
  new THREE.BoxGeometry(0.6, 0.55, 0.52),
  mSheepFace  // dark muzzle toon material
);
// Wool body separate material for readability
const body = new THREE.Mesh(
  new THREE.SphereGeometry(0.8, 12, 10),
  mSheepWool  // white roughness:0.9
);
```

**Character rules:**
- Sharp pupils (small black sphere on white sclera sphere) — no googly eyes
- V-shaped brows for emotion
- Rectangular gridded teeth (not circle smiles)
- Progressive gags (`purpleLevel: 0 → 1` for panicking characters)
- Eye-dart saccades (random micro-rotations on eyes every 8–12 frames)

---

## Layer 5 — Render (`capture.mjs`)

**Tool:** `node tools/capture.mjs video renders/output.mp4`

### What it does

1. Launches **headless Chrome** with `--use-angle=default` (GPU acceleration)
2. Loads `index.html` → `dist/bundle.js`
3. Seeks to frame 0, calls `renderFrame(0)` → captures PNG via `Page.captureScreenshot`
4. Advances frame by frame up to `TOTAL_FRAMES`
5. Saves all PNGs to a temp directory
6. Calls **ffmpeg** to encode PNGs → H.264 MP4 at 30 fps, 1080×1920
7. Cleans up PNGs

### ffmpeg Encode Settings

```
-r 30
-vcodec libx264
-pix_fmt yuv420p
-crf 18
-preset slow
-movflags +faststart
```

Audio is merged separately:
```
ffmpeg -i video_only.mp4 -i data/mix.wav -c:v copy -c:a aac -b:a 192k output.mp4
```

---

## QA Loop

After render, always run:

```powershell
# 1. Pre-render lint (run BEFORE npm run render)
C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe tools/lint_project.py

# 2. Post-render QA (run AFTER npm run render)
C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe tools/short_qa.py
```

Both must pass with zero errors before the short is considered complete.

---

## Full Pipeline Diagram

```
script.json
     │
     ▼
voice_align.py ──────────────────────────────────────► data/voice.wav
     │                                                  data/words.json
     │                                                  data/lines.json
     │                                                  data/voice_env.json
     ▼
build_soundtrack.py ─────────────────────────────────► data/mix.wav
     │                (voice + sparse music + Foley)    data/stem_*.wav
     │
     ▼
npm run build (esbuild) ─────────────────────────────► dist/bundle.js
     │  (main.ts → world, cast, story, toon, shaders)
     │
     ▼
npm run stills ──────────────────────────────────────► review/*.jpg
     │  (capture.mjs → Chrome → 10 stills for inspection)
     │
 [Visual Inspect + lint_project.py 100% PASS]
     │
     ▼
npm run render ──────────────────────────────────────► renders/out.mp4
     │  (capture.mjs → Chrome → 686 PNGs → ffmpeg)
     │
     ▼
short_qa.py ─────────────────────────────────────────► QA report
     │  (loudness, loop seal, blacks, frozen frames)
     │
     ▼
  ✅ DONE
```
