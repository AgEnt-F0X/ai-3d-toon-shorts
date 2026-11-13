---
name: ricks-3d-toon-shorts
description: Build viral 30-65s seamless-looping vertical animated shorts in the @ricksclips3000 "2D period-dressed bean-head cartoon characters inside a rich inked 3D world" style, 100% in local code ($0, zero AI video generators). Includes the 38,231-frame (30fps) Rulebook, WEAK_MODEL_PLAYBOOK.md for Gemini 3.8 Flash & OpenCode, expressive multi-voice Kokoro prosody + STFT pitch/intensity shaping, sparse micro-Foley sound design (no excessive music!), syllable lip-sync, period costumes, props3d.ts + CC0 GLB loader, seamless visual+verbal loop engineering, and automated lint_project.py + 30fps QA.
---

# Ricks-Style 3D Toon Shorts (`ricks-3d-toon-shorts` v2)

Build complete vertical looping story shorts (`1080x1920` or `1440x2560` 2K at `30 fps`) where **lively, period-dressed 2D cartoon characters** (pure-white superellipse bean heads, wigs/robes/aprons/straps, syllable lip-sync, rising liquid-fill gags, plum `3:1` outlines, `3.5 HH` bodies) act inside a **hand-painted, black-ink-outlined 3D Three.js world** with carved architectural props, CC0 `.glb` models, shallow lens blur, 3-Act story lighting (`Day` $\rightarrow$ `Night-Blue` $\rightarrow$ `Golden Sunset`), expressive multi-intensity voiceover, sparse diegetic micro-Foley mastered to `-14.0 LUFS`, and a **100% seamless verbal + visual loop** from the final frame back into Frame `0`.

## Available Production Engines

This workspace contains two production-ready engines:

### Engine 1: Historical Narrative 30 FPS (`wren-pillars-short/`)
- **Best for:** Narrative historical stories, dialogue, multi-character sets, and architectural depth.
- **Features:** 8 camera shots, postprocessing ink pass + lens blur (DoF), period-accurate costumes (periwigs, fur lapels, cravats, masons in aprons), 32 scene-matched Foley cues, expressive multi-voice Kokoro prosody with single-pass polyphase resampling (zero phase-vocoder echo), and a mathematically seamless 39.5s visual & verbal loop.
- **Commands:** `npm run check`, `npm run stills`, `npm run sheet`, `npm run render`.

### Engine 2: Schema-Driven Modular 60 FPS (`shorts-engine/`)
- **Best for:** High-energy visual explainers, modern paradox shorts, business/tech facts, and procedural 3D motion graphics.
- **Features:** Driven entirely by `schemas/timeline.schema.json` beat timelines; 4 Z-parallax planes (`deepBgGroup`, `propsGroup`, `subjectRig`, `bokehGroup`); 1D & 3D spring physics solvers; continuous 3D Simplex noise drift; procedural extruded 3D props (3D arrows, glass HUD cards, shatter plane physics, bar data widgets); 2.5D articulable puppet rig; kinetic burned-in 1-2 word subtitles with glowing keyword emphasis; procedural 48 kHz stereo SFX trigger synthesis via `audio/sfx_triggers.py`.
- **Commands:** `npm run check`, `npm run stills`, `npm run sheet`, `npm run render`.
1. **`WEAK_MODEL_PLAYBOOK.md`** *(Read FIRST — especially for `Gemini 3.8 Flash`, Antigravity, and fast OpenCode models!)*: Contains exact Windows Python paths, copy-paste `script.json` emotional voice weights, safe camera distance tables, era costume recipes, loop math, and mandatory `lint_project.py` checks.
2. **`RULEBOOK.md`**: Contains the measured `30 fps` targets from `38,231` frames across 22 viral shorts (`200M+` views).

## Core V2 Quality Laws (Non-Negotiable)
1. **Instant Paradox Hook + Seamless Loop:** Open in the first 5–6 words with the paradoxical action (`0.00 s`), use crystal-clear concrete stakes (never vague idioms like *"loses the fight"*), pivot with `"You see,"` + physical analogy, and end Beat 8 with an open connector (`"...just because"`, `"...wondering why"`) while gliding the camera back into `LOOP_CAM_POS` (Frame `0`) so the short loops infinitely.
2. **Expressive Dynamic Voiceover (`tools/voice_align.py`):** Blend Kokoro voice vectors (`am_puck`, `am_michael`, `am_fenrir`, `am_echo`) + `pitch_semi` (`-0.7` to `+2.2 st`) + `gain_db` per emotional beat, and export `data/voice_env.json` (`30 fps`) to drive real character syllable lip-sync!
3. **NO Excessive Music — Sparse Micro-Foley Rules (`audio/build_soundtrack.py`):** Keep `>= 65%` of the video **free of melodic music** (`Voice-to-Stereo margin >= 20 dB`). Use a soft low-passed pad (`-22 LU` under voice) **only** during the `"You see,"` cutaway, and carry every other scene with crisp, realistic micro-Foley locked to exact word frames (footsteps, wood creaks, rising kettle-steam hiss, gold coin pouch jingle, stone slide, brass caliper tink, camera shutter click).
4. **Period Costumes & Lively Micro-Acting (`src/toon.ts` + `src/cast.ts`):** Dress every character for the exact historical/modern setting (wigs, cravats, fur lapels, leather aprons, pocket chains, camera straps). Use sharp pupils + V-brows + rectangular gridded teeth (never goofy white circle eyes!), `talk` lip-sync, progressive visual gags (`purpleLevel: 0 -> 1`), eye-dart saccades, and background prop actions.
5. **Rich 3D Assets (`src/props3d.ts` + `assets/models/*.glb`):** Combine sculpted `twoTone()` 3D architectural kits (voussoir stone arches, Corinthian volute capitals, market stalls, carts, tables, portraits) with ground-snapped CC0 `.glb` props via `loadCC0Glb()`.
6. **Automated Verification (`tools/lint_project.py` + `tools/short_qa.py`):** Every build must pass `npm run check`, visual inspection of rendered stills, `short_qa.py` (`0` black/frozen frames, `-14.0 LUFS`), and `lint_project.py` (`ALL LINT CHECKS PASSED`).
