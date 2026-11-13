# 🏛️ The Pillars That Hold Up Nothing

> **"He secretly left a two-inch gap at the top of every pillar holding up this town hall."**

A faceless AI-generated animated short built with the **ricks-3d-toon-shorts** pipeline.  
Made by **Traycer Carbon (Google Gemini)** · November 2026

---

## 📺 Story

| Field | Value |
|-------|-------|
| **Title** | The Pillars That Hold Up Nothing |
| **Setting** | Windsor Guildhall, Berkshire, England — 1689 |
| **Genre** | Historical Comedy / Architecture Trick |
| **Loop Type** | Seamless verbal + visual loop |
| **Hook** | "He secretly left a two-inch gap at the top of every pillar holding up this town hall." |

### Script Summary

| # | Beat | Line |
|---|------|------|
| 1 | 🎣 Hook | He secretly left a two-inch gap at the top of every pillar holding up this town hall. |
| 2 | 📍 Setting | It's sixteen eighty-nine, and when the mayor walks in and sees a giant ceiling with nothing underneath, his face goes purple. |
| 3 | 😡 Character Outburst | "One meeting upstairs and we'll crash right through the floor!" |
| 4 | 💰 Ultimatum | So the council refuses to pay the architect a single penny until he builds four stone columns down the middle. |
| 5 | 👣 Irony Stomp | The council marches upstairs, stomps on the boards, and cheers, convinced their pillars saved the building. |
| 6 | 🌙 Mechanism Pivot | You see, his heavy oak beams were angled into the outer stone walls like an arch, carrying the whole room on their own. |
| 7 | 💡 Secret Trick | So to prove them wrong, he stopped every pillar two inches short of the wood. |
| 8 | 🔁 Loop Connector | Three hundred years later, the ceiling hasn't budged, and crowds still gather underneath just because *(→ loops back to line 1)* |

### Cast

| Character | Role |
|-----------|------|
| Narrator | Dry wit storyteller |
| Mayor | Purple-faced city official |
| Sir Christopher Wren | Period-dressed architect |
| Councillors | Panicking town officials |

**Historical Sources:**
- Windsor Guildhall, High Street, Windsor, Berkshire — Historic England Grade I (List Entry `1117708`)
- Royal Borough of Windsor & Maidenhead Museum
- Completed 1689 by Sir Christopher Wren; four decorative columns stop ~2 inches short of the timber beams above

---

## ⚙️ Technical Specs

| Spec | Value |
|------|-------|
| **Resolution** | 1080 × 1920 (9:16 vertical) |
| **FPS** | 30 |
| **Render** | Chrome ANGLE GPU → ffmpeg MP4 |
| **File** | `renders/wren-pillars.mp4` (~38 MB) |

### Source Modules

| File | Purpose |
|------|---------|
| `src/main.ts` | Entry point, renderer setup |
| `src/world.ts` | Windsor Guildhall scene geometry |
| `src/cast.ts` | Character rigs + lip-sync |
| `src/story.ts` | Shot timeline + camera |
| `src/toon.ts` | Toon shading materials |
| `src/paint.ts` | Hand-painted textures |
| `src/props3d.ts` | Procedural pillars, beams, hall furniture |
| `src/captions.ts` | Word-level captions |
| `src/lights.ts` | Per-shot lighting |
| `src/grade.ts` | Colour grading |
| `src/ink.ts` | Ink outline effect |
| `src/lensblur.ts` | Bokeh depth of field |
| `src/shade.ts` | Toon ramp shader |
| `src/cardshade.ts` | Flat card shading |

---

## 🏗️ Project Structure

```
wren-pillars-short/
├── src/              ← All TypeScript source (see table above)
├── tools/
│   ├── capture.mjs       ← Headless Chrome frame capture
│   ├── voice_align.py    ← Kokoro TTS + Whisper alignment
│   ├── lint_project.py   ← Pre-render lint
│   └── short_qa.py       ← Post-render QA
├── data/
│   └── shots.json        ← Shot cuts
├── audio/            ← Foley samples
├── SCRIPT.md         ← Full narration script with voice notes
├── script.json       ← Machine-readable script with per-line prosody params
├── index.html
├── package.json
└── tsconfig.json
```

---

## 🚀 How to Build

```powershell
cd wren-pillars-short
npm install

# Generate voice + alignment
C:\Users\Admin\.faceless-shorts\venv\Scripts\python.exe tools/voice_align.py

# Mix audio
C:\Users\Admin\.faceless-shorts\venv\Scripts\python.exe tools/build_soundtrack.py

# Lint
C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe tools/lint_project.py

# Render
npm run render
# → renders/wren-pillars.mp4

# QA
C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe tools/short_qa.py
```

> See [TOOLS_SETUP.md](../../docs/TOOLS_SETUP.md) for Python environment setup.

---

## 🏆 Reference Status

This project is the **gold-standard reference** for the pipeline.  
All new shorts should be compared against this project's structure and output quality.

---

*Made with the [ricks-3d-toon-shorts](../../skills/ricks-3d-toon-shorts/SKILL.md) pipeline*
