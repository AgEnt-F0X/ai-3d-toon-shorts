# Workspace Agent Rules (Antigravity Gemini 3.8 Flash & OpenCode)

When asked to build an animated story short, RicksClips-style 3D/2D cartoon short, or faceless vertical video in this workspace:

## 1. Activate Skill & Read Playbook First
- Load and follow `skills/ricks-3d-toon-shorts/SKILL.md` and **`skills/ricks-3d-toon-shorts/WEAK_MODEL_PLAYBOOK.md`** in full before writing a single line of script or code.
- Start new projects by copying `skills/ricks-3d-toon-shorts/templates/short-starter/` (which has `src/anim.ts`, multi-era wardrobe in `src/toon.ts`, and 16+ 3D parametric builders in `src/props3d.ts` pre-wired).
- Use `shorts/wren-pillars-short/` and `shorts/kingfisher-bullet-train-short/` in this workspace as your proven, working reference projects!

## 2. Exact Windows Tool & Python Paths (Never Guess!)
- **TTS + Whisper + SciPy DSP (`voice_align.py`, `build_soundtrack.py`):**
  `C:\Users\Admin\.faceless-shorts\venv\Scripts\python.exe`
- **PIL Frame QA, Preflight & Linter (`short_qa.py`, `preflight_check.py`, `lint_project.py`):**
  `C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe`
  *(Never import `scipy` inside Python 3.12; always use `.faceless-shorts\venv` for `scipy`/`kokoro`/`faster_whisper`.)*
- **3D WebGL Bundling & Capture:**
  Use `esbuild` + `node tools/capture.mjs` (Chrome ANGLE GPU). Never use Remotion webpack bundles on `C:` (each copies `1.3 GB` into `%TEMP%`).
- **Context & Token Optimization (Headroom):**
  Use `headroom wrap opencode` or `headroom wrap claude` for CLI agent runs to cut tool output & log tokens by 20–57%. Headroom proxy runs on `http://127.0.0.1:8787` with registered MCP tools (`headroom_retrieve`).
- **3-Tier TTS Synthesis Stack in `tools/voice_align.py`:**
  1. **Google Colab VoiceStudio ($0 Cloud GPU):** If `COLAB_VOICE_URL` is set in `.env` (e.g. from `notebooks/VoiceStudio_Colab_TTS.ipynb`), `voice_align.py` automatically synthesizes speech on the free cloud T4 GPU using OmniVoice / CosyVoice. Full setup: `docs/COLAB_VOICE_SETUP.md`.
  2. **ElevenLabs:** If `ELEVENLABS_API_KEY` is present in `.env`, synthesizes via ElevenLabs REST API.
  3. **Local Kokoro TTS ($0 Offline Fallback):** If neither is configured, automatically falls back to local `kokoro-onnx` on CPU using multi-voice blends (`am_puck`, `am_michael`, `am_fenrir`, `am_echo`).
  Implement all TTS synthesis exclusively inside `tools/voice_align.py` so `voice.wav`, `words.json`, `voice_env.json`, `build_soundtrack.py`, and `lint_project.py` remain intact.

## 3. Non-Negotiable Creative & Technical Guardrails
1. **Hook & Seamless Loop:** Sentence 1 must hook in the first 6 words with a concrete paradox (`0.00 s`). Sentence 8 must end on an open connector (`"...just because"`, `"...wondering why"`) that grammatically continues into Sentence 1 while the camera glides back to `LOOP_CAM_POS` (Frame `0`). Never use vague idioms like *"loses the fight"*—state concrete stakes (money, survival, law).
2. **Pacing & Speech Tempo (3.2–3.8 WPS):** Video must maintain snappy viral pacing: **3.2 to 3.8 words/second** (target short duration **32–42s**). Never produce dragging > 50s voiceovers (< 2.65 wps). Inter-sentence pauses must be trimmed to **100–160 ms**.
3. **Voice Consistency Across Lines:** Lock a single consistent voice/instruct prompt and fixed random seed across all lines when using Qwen3-TTS, or use single ElevenLabs voice, or blend Kokoro style vectors with a fixed base. Never let vocal timbre drift wildly between shots.
4. **Grounded Anchor Law (NO Sunken Feet, NO Floating Scenery):**
   - Character Rig canvas MUST be `600 x 1000` with `sole = 975`, translated via `g.translate(0, (975 - 500) * SU, 0)` so `y = 0.0` anchors shoes precisely to the floor. Never use `480x760` (which amputates shins/feet!).
   - Contact shadows must use alpha-transparent dark radial gradients; never opaque white multiply planes.
   - All ground objects (trees, grass slabs, rails, platforms) must sit at `y = 0.0` or follow terrain elevation.
   - Background ridges/mountains must sit at $Z \le -5.0$ with vertical base skirts extending below the camera frustum so camera pitch/pan never reveals floating slabs or void.
5. **Comic FX & Badges Anchored Correctly:** Anchor dynamic visual badges, sweat drops, squiggles, and burst stars directly relative to character heads (`headTop + 0.12`) or point of origin, never at arbitrary floating screen coordinates.
6. **Controlled Sparse Audio (NO Excessive Music!):** Keep `>= 65%` of the video free of melodic background music (`Voice-to-Stereo margin >= 20 dB`). Use a soft atmospheric pad (`-22 LU` under voice) *only* on the `"You see,"` explanation beat, and rely on crisp, scene-matched diegetic micro-Foley at exact word frames. Master to `-14.0 LUFS` / `<= -1.2 dBTP`.
7. **Lively Period-Dressed Cast:** Dress every character for the exact era/role (wigs, fur lapels, cravats, pocket chains, aprons, camera straps). Use sharp pupils + V-brows + rectangular gridded teeth (never giant white circle googly eyes), progressive gags (`purpleLevel: 0 -> 1`), eye-dart saccades, and active props.
8. **Mandatory Self-Check Before Delivery:** Always run `python tools/preflight_check.py`, visually inspect rendered JPEG stills from every shot, then run `short_qa.py` and `lint_project.py` until `ALL LINT CHECKS PASSED (100% READY)!` prints.
