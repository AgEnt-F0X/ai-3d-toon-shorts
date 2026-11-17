# Workspace Agent Rules (Antigravity Gemini 3.8 Flash & OpenCode)

When asked to build an animated story short, RicksClips-style 3D/2D cartoon short, or faceless vertical video in this workspace:

## 1. Activate Skill & Read Playbook First
- Load and follow `skills/ricks-3d-toon-shorts/SKILL.md` and **`skills/ricks-3d-toon-shorts/WEAK_MODEL_PLAYBOOK.md`** in full before writing a single line of script or code.
- Start new projects by copying `skills/ricks-3d-toon-shorts/templates/short-starter/` (which has `src/anim.ts`, multi-era wardrobe in `src/toon.ts`, and 16+ 3D parametric builders in `src/props3d.ts` pre-wired).
- Use `shorts/wren-pillars-short/` and `shorts/balloon-sheep-short/` in this workspace as your proven, working reference projects!

## 2. Exact Windows Tool & Python Paths (Never Guess!)
- **TTS + Whisper + SciPy DSP (`voice_align.py`, `build_soundtrack.py`):**
  `C:\Users\Admin\.faceless-shorts\venv\Scripts\python.exe`
- **PIL Frame QA & Linter (`short_qa.py`, `lint_project.py`):**
  `C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe`
  *(Never import `scipy` inside Python 3.12; always use `.faceless-shorts\venv` for `scipy`/`kokoro`/`faster_whisper`.)*
- **3D WebGL Bundling & Capture:**
  Use `esbuild` + `node tools/capture.mjs` (Chrome ANGLE GPU). Never use Remotion webpack bundles on `C:` (each copies `1.3 GB` into `%TEMP%`).
- **3-Tier TTS Synthesis Stack in `tools/voice_align.py`:**
  1. **Google Colab VoiceStudio ($0 Cloud GPU):** If `COLAB_VOICE_URL` is set in `.env` (e.g. from `notebooks/VoiceStudio_Colab_TTS.ipynb`), `voice_align.py` automatically synthesizes speech on the free cloud T4 GPU using OmniVoice / CosyVoice. Full setup: `docs/COLAB_VOICE_SETUP.md`.
  2. **ElevenLabs:** If `ELEVENLABS_API_KEY` is present in `.env`, synthesizes via ElevenLabs REST API.
  3. **Local Kokoro TTS ($0 Offline Fallback):** If neither is configured, automatically falls back to local `kokoro-onnx` on CPU using multi-voice blends (`am_puck`, `am_michael`, `am_fenrir`, `am_echo`).
  Implement all TTS synthesis exclusively inside `tools/voice_align.py` so `voice.wav`, `words.json`, `voice_env.json`, `build_soundtrack.py`, and `lint_project.py` remain intact.

## 3. Non-Negotiable Creative & Technical Guardrails
1. **Hook & Seamless Loop:** Sentence 1 must hook in the first 6 words with a concrete paradox (`0.00 s`). Sentence 8 must end on an open connector (`"...just because"`, `"...wondering why"`) that grammatically continues into Sentence 1 while the camera glides back to `LOOP_CAM_POS` (Frame `0`). Never use vague idioms like *"loses the fight"*—state concrete stakes (money, survival, law).
2. **Expressive Voiceover:** Never run flat single-voice TTS. Always vary `voices` vector blends (`am_puck`, `am_michael`, `am_fenrir`, `am_echo`), `speed`, `pitch_semi`, and `gain_db` per line in `script.json`, and wire `data/voice_env.json` to `talk` in `src/cast.ts` for syllable lip-sync.
3. **Controlled Sparse Audio (NO Excessive Music!):** Keep `>= 65%` of the video free of melodic background music (`Voice-to-Stereo margin >= 20 dB`). Use a soft atmospheric pad (`-22 LU` under voice) *only* on the `"You see,"` explanation beat, and rely on crisp, scene-matched diegetic micro-Foley at exact word frames. Master to `-14.0 LUFS` / `<= -1.2 dBTP`.
4. **Lively Period-Dressed Cast:** Dress every character for the exact era/role (wigs, fur lapels, cravats, pocket chains, aprons, camera straps). Use sharp pupils + V-brows + rectangular gridded teeth (never giant white circle googly eyes), progressive gags (`purpleLevel: 0 -> 1`), eye-dart saccades, and active props.
5. **Mandatory Self-Check Before Delivery:** Always visually inspect rendered stills from every shot, then run both `short_qa.py` and `lint_project.py` until `ALL LINT CHECKS PASSED (100% READY)!` prints.
