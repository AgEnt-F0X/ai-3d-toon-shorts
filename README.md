# 🎬 AI 3D Toon Shorts — Faceless Video Pipeline

> Build viral, historically accurate, 3D-animated faceless shorts with AI narration, word-level lip-sync, and seamless loops — entirely in code, no Blender, no After Effects.

---

## 🚀 Featured Shorts

| Short | Story | Made By | Duration | Render Link |
|-------|-------|---------|----------|-------------|
| 🐑 [The Sheep That Tested The Sky](shorts/balloon-sheep-short/README.md) | France sent a sheep to space to test if sky air was lethal (1783) | Antigravity Gemini | 22.9 s | [Watch MP4](shorts/balloon-sheep-short/renders/balloon-sheep-short.mp4) |
| 🏛️ [The Pillars That Hold Up Nothing](shorts/wren-pillars-short/README.md) | Sir Christopher Wren's decorative pillars that carry zero load (1689) | Traycer Carbon Gemini | ~38 s | [Watch MP4](shorts/wren-pillars-short/renders/wren-pillars.mp4) |
| 🌉 [The Bridge That Whistled](shorts/bridge-whistle-short/README.md) | 60 soldiers marched in step whistling until mechanical resonance collapsed Broughton bridge (1831) | Antigravity Gemini | 32.8 s | [Watch MP4](shorts/bridge-whistle-short/renders/bridge-whistle.mp4) |

> **📺 Video renders** are tracked directly in this repository using **Git LFS** (~58 MB total). See [docs/RENDERS.md](docs/RENDERS.md) for full technical breakdown and reproduction instructions.

---

## 🧰 Tech Stack

```
TypeScript + Three.js      →  3D scene, toon shading, procedural characters
esbuild                    →  Fast TS bundler
Headless Chrome (ANGLE GPU) →  Frame-by-frame PNG capture
ffmpeg                     →  PNGs → MP4 encode
Kokoro TTS (kokoro-onnx)   →  Multi-voice neural TTS
faster-whisper             →  Word-level forced alignment
SciPy DSP                  →  EQ, compression, loudness normalisation
postprocessing (Three.js)  →  Bloom, DOF, ink outline, colour grade
```

---

## 📁 Repository Structure

```
.
├── README.md                        ← You are here
├── AGENTS.md                        ← AI agent rules for this workspace
├── GEMINI.md                        ← Antigravity/Gemini-specific rules
├── .gitignore
│
├── skills/                          ← AI agent skill files
│   └── ricks-3d-toon-shorts/
│       ├── SKILL.md                 ← Full pipeline skill for AI agents
│       ├── WEAK_MODEL_PLAYBOOK.md   ← Guidance for smaller/weaker models
│       ├── RULEBOOK.md              ← Creative & technical non-negotiables
│       ├── references/              ← Measurement references
│       └── templates/               ← Reusable code templates
│           ├── audio/               ← voice_align, build_soundtrack, dsp templates
│           └── shaders/             ← GLSL toon shader templates
│
├── shorts/                          ← Completed short film projects
│   ├── balloon-sheep-short/         ← 🐑 Antigravity Gemini (Nov 2026)
│   │   ├── README.md
│   │   ├── script.json
│   │   ├── src/                     ← All TypeScript source
│   │   ├── tools/                   ← capture.mjs, lint, QA, TTS scripts
│   │   ├── data/                    ← shots.json, cues.md
│   │   ├── audio/                   ← Committed Foley samples
│   │   ├── index.html
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── wren-pillars-short/          ← 🏛️ Traycer Carbon Gemini (Nov 2026)
│   │   ├── README.md
│   │   ├── SCRIPT.md
│   │   ├── script.json
│   │   └── ...
│   │
│   └── bridge-whistle-short/        ← 🌉 Antigravity Gemini (Nov 2026)
│       ├── index.html
│       ├── script.json
│       ├── renders/bridge-whistle.mp4
│       └── ...
│
├── notebooks/
│   └── VoiceStudio_Colab_TTS.ipynb  ← 🎙️ 1-Click Free Google Colab GPU Voice Server
│
└── docs/
    ├── PIPELINE.md                  ← Full 5-layer pipeline explanation
    ├── HOW_TO_MAKE_A_SHORT.md       ← Step-by-step guide for new shorts
    ├── COLAB_VOICE_SETUP.md         ← $0 Free Google Colab GPU voiceover setup guide
    ├── TOOLS_SETUP.md               ← Python envs, Node, ffmpeg, Chrome setup
    └── RENDERS.md                   ← Where to download the rendered MP4s
```

---

## ⚡ Quick Start

### 1. Clone

```bash
git clone https://github.com/YOUR_USERNAME/ai-3d-toon-shorts.git
cd ai-3d-toon-shorts
```

### 2. Set up tools

See **[docs/TOOLS_SETUP.md](docs/TOOLS_SETUP.md)** for full setup (Python envs, Node, ffmpeg, Chrome).

### 🎙️ Voiceover Options ($0 Free GPU, ElevenLabs, or Local CPU)

The pipeline supports a flexible 3-tier synthesis stack in `tools/voice_align.py`:
1. **Google Colab GPU ($0 Free Cloud T4):** Run [notebooks/VoiceStudio_Colab_TTS.ipynb](notebooks/VoiceStudio_Colab_TTS.ipynb) on a free Google Colab T4 GPU (powered by VoiceStudio / OmniVoice). Set `COLAB_VOICE_URL=https://xyz.trycloudflare.com` in `.env` and `voice_align.py` synthesizes on cloud GPU automatically! Complete guide: **[docs/COLAB_VOICE_SETUP.md](docs/COLAB_VOICE_SETUP.md)**.
2. **ElevenLabs:** Set `ELEVENLABS_API_KEY` in `.env` for ElevenLabs v4/v3 emotional narration.
3. **Local Kokoro ($0 Offline CPU Fallback):** If no remote URL or API key is set, the pipeline automatically falls back to local `kokoro-onnx` on CPU using multi-voice blends (`am_puck`, `am_michael`, `am_fenrir`, `am_echo`).

### 3. Build a short

```powershell
cd shorts/balloon-sheep-short
npm install

# Generate voice
C:\path\to\.faceless-shorts\venv\Scripts\python.exe tools/voice_align.py

# Mix audio
C:\path\to\.faceless-shorts\venv\Scripts\python.exe tools/build_soundtrack.py

# Lint (must pass 100%)
python tools/lint_project.py

# Preview stills
npm run stills

# Full render
npm run render
# → renders/balloon-sheep-short.mp4

# QA
python tools/short_qa.py
```

### 4. Make your own short

Read **[docs/HOW_TO_MAKE_A_SHORT.md](docs/HOW_TO_MAKE_A_SHORT.md)** and use the **[skills/ricks-3d-toon-shorts/SKILL.md](skills/ricks-3d-toon-shorts/SKILL.md)** as your AI agent instruction set.

---

## 🎨 Core Creative Rules

1. **Hook in 6 words** — sentence 1 must state a concrete paradox, never a vague idiom
2. **Seamless loop** — sentence 8 ends on a grammatical connector that flows back into sentence 1
3. **Expressive multi-voice TTS** — blend Kokoro voices per line (`speed`, `pitch_semi`, `gain_db`)
4. **Sparse music** — ≥ 65% of video is music-free; only a soft pad on the "You see" beat
5. **No googly eyes** — sharp pupils + V-brows + rectangular gridded teeth on all characters
6. **Period-dressed cast** — every character wears era-accurate clothes, wigs, props
7. **QA gate** — `lint_project.py` must print `ALL LINT CHECKS PASSED` before any render

---

## 🤖 AI Agent Skills

The `skills/ricks-3d-toon-shorts/` directory contains everything an AI coding agent needs to build a new short from scratch:

- **`SKILL.md`** — The master instruction manual (read this first)
- **`WEAK_MODEL_PLAYBOOK.md`** — Simplified playbook for Gemini Flash / smaller models
- **`RULEBOOK.md`** — Non-negotiable creative and technical constraints
- **`templates/`** — Copy-paste starting points for audio scripts, shader code

These skill files are designed to work with [Antigravity](https://antigravity.dev) AI agents and [Claude Code](https://claude.ai/code), following the [Agent Skills](https://docs.antigravity.dev/skills) format.

---

## 🏗️ Pipeline Overview

```
 ┌─────────────────────────────────────────────────────────┐
 │                   5-LAYER PIPELINE                      │
 │                                                         │
 │  1. SCRIPT    script.json  →  8-line seamless loop      │
 │       ↓                                                 │
 │  2. VOICE     voice_align.py  →  voice.wav + words.json │
 │       ↓        (Kokoro TTS + Whisper alignment)         │
 │  3. AUDIO     build_soundtrack.py  →  mix.wav           │
 │       ↓        (voice + sparse music + Foley DSP)       │
 │  4. WORLD     npm run build  →  Three.js scene          │
 │       ↓        (cast.ts, world.ts, story.ts, toon.ts)   │
 │  5. RENDER    node tools/capture.mjs video out.mp4      │
 │                (Chrome ANGLE GPU → PNGs → ffmpeg)       │
 └─────────────────────────────────────────────────────────┘
```

See **[docs/PIPELINE.md](docs/PIPELINE.md)** for full details.

---

## 📋 QA Standards

| Check | Target | Tool |
|-------|--------|------|
| Lint | ALL CHECKS PASSED | `lint_project.py` |
| Loudness | −14 LUFS / −1.2 dBTP | `short_qa.py` |
| Voice/Bed margin | ≥ 20 dB | `short_qa.py` |
| Loop seal | < 0.01 mean pixel diff | `short_qa.py` |
| Black frames | 0 | `short_qa.py` |
| Frozen frames | 0 | `short_qa.py` |

---

## 🙏 Credits

| Contributor | Role |
|-------------|------|
| **Traycer Carbon (Google Gemini)** | Built `wren-pillars-short` (gold-standard reference) |
| **Antigravity Gemini (Google DeepMind)** | Built `balloon-sheep-short`; created this repo structure |
| **Kokoro** | Open-weight TTS model |
| **faster-whisper** | Word-level forced alignment |
| **Three.js** | 3D WebGL renderer |

---

## 📄 License

MIT — see [LICENSE](LICENSE)

*All historical facts are sourced from public archives and museums as cited in each short's README.*
