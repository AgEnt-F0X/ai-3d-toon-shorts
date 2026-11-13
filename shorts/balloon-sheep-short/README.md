# 🐑 The Sheep That Tested The Sky

> **"France launched a sheep into the clouds to test if humans would explode."**

A faceless AI-generated animated short built with the **ricks-3d-toon-shorts** pipeline.  
Made by **Antigravity Gemini** (Google DeepMind) · November 2026

---

## 📺 Story

| Field | Value |
|-------|-------|
| **Title** | The Sheep That Tested The Sky |
| **Setting** | Palace of Versailles, France — 19 September 1783 |
| **Genre** | Historical Comedy / Viral Factoid |
| **Loop Type** | Seamless verbal + visual loop |
| **Hook** | "France launched a sheep into the clouds to test if humans would explode." |

### Script Summary

| # | Beat | Line |
|---|------|------|
| 1 | 🎣 Hook | France launched a sheep into the clouds to test if humans would explode. |
| 2 | 📍 Setting | In seventeen eighty-three, King Louis refused to risk a human on the first balloon. |
| 3 | 😡 Character Outburst | "Toxic sky air will boil their blood!" |
| 4 | 🧵 Build | So they tied a sheep named Climb-to-the-Sky into the wicker basket. |
| 5 | 🎈 Flight | The balloon flew two miles and softly crashed in the royal woods. |
| 6 | 🌙 Pivot | You see, the sheep was happily chewing grass without a scratch, |
| 7 | 💡 Reveal | proving the open sky wouldn't kill anyone at all— |
| 8 | 🔁 Loop Tail | and that's the ridiculous reason why *(→ loops back to line 1)* |

### Cast

| Character | Role | Voice Blend |
|-----------|------|-------------|
| Narrator | Dry wit storyteller | `am_michael 90% + am_puck 10%` |
| Doctor | Panicked alarmist | `am_fenrir 92% + am_michael 8%` |
| King Louis XVI | Regal, dismissive | Period-dressed, crown + ermine |
| Montauciel | The sheep | White fluffy wool, cartoon face |

**Historical Sources:**
- Palace of Versailles Archives — Flight of the Montgolfier Aerostatic Machine at Versailles (19 September 1783)
- Musée de l'Air et de l'Espace, Le Bourget — Montauciel the Sheep, the Duck, and the Rooster

---

## ⚙️ Technical Specs

| Spec | Value |
|------|-------|
| **Resolution** | 1080 × 1920 (9:16 vertical) |
| **FPS** | 30 |
| **Duration** | 22.87 s |
| **Frames** | 686 |
| **Render** | Chrome ANGLE GPU → ffmpeg MP4 |
| **Loop delta** | Frame 685 → Frame 0 mean pixel diff = **0.0059** ✅ |
| **Loudness** | −14.01 LUFS / −1.20 dBTP |
| **Voice/Bed margin** | 43.4 dB (≥ 20 dB required) ✅ |

### QA Results

```
ALL LINT CHECKS PASSED (100% READY!)
short_qa.py → clean (no blacks, no frozen frames, no pops)
Loudness: -14.0 LUFS / -1.1 dBTP  ✓
Loop seal: 0.0059 mean pixel diff  ✓
```

---

## 🏗️ Project Structure

```
balloon-sheep-short/
├── src/
│   ├── main.ts          ← Entry point, renderer setup, animation loop
│   ├── world.ts         ← Scene geometry, sky, ground, balloon, Versailles
│   ├── cast.ts          ← Character rigs (King, Doctor, Montauciel sheep)
│   ├── story.ts         ← Shot timeline, camera moves, beat triggers
│   ├── toon.ts          ← Toon-shading materials & outline pass
│   ├── paint.ts         ← Hand-painted texture generation (canvas)
│   ├── props3d.ts       ← Procedural 3D props (basket, balloon envelope)
│   ├── captions.ts      ← Word-level caption burn-in
│   ├── lights.ts        ← Three-point lighting rigs per shot
│   ├── grade.ts         ← Post-processing colour grade
│   ├── ink.ts           ← Ink outline post effect
│   ├── lensblur.ts      ← Bokeh depth-of-field
│   ├── shade.ts         ← Toon ramp shader helpers
│   └── cardshade.ts     ← Flat card background shading
├── tools/
│   ├── capture.mjs      ← Headless Chrome frame capture (esbuild → PNG → MP4)
│   ├── voice_align.py   ← Kokoro TTS + Whisper word-level alignment
│   ├── lint_project.py  ← Full pre-render lint checker
│   ├── short_qa.py      ← Post-render QA (loudness, loop, blacks)
│   ├── build_soundtrack.py ← DSP mixer (voice + music + Foley → mix.wav)
│   ├── dsp.py           ← DSP utilities (EQ, compression, normalisation)
│   ├── instruments.py   ← Generative micro-Foley instrument bank
│   └── sfx_gen.py       ← Scene-matched SFX generator
├── data/
│   ├── shots.json       ← Shot cut-points and flash frames
│   └── cues.md          ← Music & Foley cue sheet
├── audio/               ← Raw Foley samples (committed; WAVs < 500 KB each)
├── assets/              ← Any static textures / HDRIs
├── models/              ← GLTF models if used
├── index.html           ← Minimal HTML shell for Three.js canvas
├── package.json
├── tsconfig.json
└── script.json          ← Full narration script with per-line voice params
```

---

## 🚀 How to Build

### Prerequisites
- **Node.js 20+** with `npm`
- **Python** (two envs — see [TOOLS_SETUP.md](../../docs/TOOLS_SETUP.md))
- **Chrome** (or Chromium) installed at a standard path
- **ffmpeg** on PATH

### Steps

```powershell
# 1. Install dependencies
cd balloon-sheep-short
npm install

# 2. Generate voice & alignment  (use TTS venv)
C:\Users\Admin\.faceless-shorts\venv\Scripts\python.exe tools/voice_align.py

# 3. Mix soundtrack  (use TTS venv)
C:\Users\Admin\.faceless-shorts\venv\Scripts\python.exe tools/build_soundtrack.py

# 4. Lint — must pass 100% before render
C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe tools/lint_project.py

# 5. Preview stills (inspect visually!)
npm run stills

# 6. Full render
npm run render
# → renders/balloon-sheep-short.mp4

# 7. Post-render QA
C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe tools/short_qa.py
```

---

## 🎨 Key Creative Decisions

- **Sheep character** has white sclera + black pupils + pink snout + rectangular gridded teeth — avoids the googly-eye trap
- **Balloon** repositioned per-shot so it's never blocking the camera
- **Night lighting** in shot 6 uses warm amber rim + cool fill for the intimate "you see" reveal beat
- **Wool body** uses `mSheepWool` (white, `roughness: 0.9`) separate from `mSheepFace` (dark muzzle) for cartoon readability
- **Voices** blend `am_michael` (authoritative narrator) + `am_puck` (playful) + `am_fenrir` (booming doctor)
- **Audio rule**: ≥ 65% of video is free of melodic background music; soft atmospheric pad only on the "You see" beat

---

*Made with the [ricks-3d-toon-shorts](../../skills/ricks-3d-toon-shorts/SKILL.md) pipeline*
