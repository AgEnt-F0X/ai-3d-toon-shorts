# Antigravity Rules — Ricks-Style 3D Toon Shorts (`Gemini 3.8 Flash` Ready)

Always follow `AGENTS.md` and `.agents/skills/ricks-3d-toon-shorts/WEAK_MODEL_PLAYBOOK.md` when creating or editing animated shorts in this workspace.

Quick checklist for `Gemini 3.8 Flash`:
1. Copy `wren-pillars-short/` structure (`src/`, `tools/`, `audio/`, `package.json`, `tsconfig.json`, `index.html`) when starting a new 3D toon short.
2. Run `voice_align.py` and `build_soundtrack.py` ONLY with `C:\Users\Admin\.faceless-shorts\venv\Scripts\python.exe`.
3. Run `short_qa.py` and `lint_project.py` ONLY with `C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe`.
4. Keep melodic music silent for `>= 65%` of the short; use scene-matched micro-Foley + expressive multi-voice Kokoro prosody.
5. Inspect rendered JPEG stills of every shot visually before running `npm run render`, and never finish until `lint_project.py` prints `ALL LINT CHECKS PASSED`!
