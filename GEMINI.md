# Antigravity Rules — Ricks-Style 3D Toon Shorts (`Gemini 3.8 Flash` Ready)

Always follow `AGENTS.md` and `skills/ricks-3d-toon-shorts/WEAK_MODEL_PLAYBOOK.md` when creating or editing animated shorts in this workspace.

Quick checklist for `Gemini 3.8 Flash`:
1. Copy `skills/ricks-3d-toon-shorts/templates/short-starter/` structure (`src/`, `tools/`, `audio/`, `data/`, `package.json`, `tsconfig.json`, `index.html`) when starting a new 3D toon short.
2. Use `src/anim.ts` (`saccadeAt`, `idleAlive`, `springImpulse`, `windowCurve`, `rampHold`, `applyBuoyancy`, `applyDropBounce`, `updatePathArrows`) so characters and props have continuous micro-acting and never freeze.
3. Import ready-to-use multi-era costumes from `src/toon.ts` (`ROMAN_SENATOR`, `ROMAN_SOLDIER`, `MEDIEVAL_KING`, `PEASANT_WORKER`, `ROYAL_1700S`, `SCHOLAR_1700S`, `SOLDIER_1700S`, `INDUSTRIAL_BOSS_1800S`, `ENGINEER_1800S`, `GENERAL_1900S`, `SCIENTIST_LAB`, `MODERN_TOURIST`) and articulated props (`sword`, `spyglass`, `quill`, `torch`, `lantern`, `hammer`, `megaphone`, `blueprint`, `scales`, `goblet`, `cane`, `coinbag`, `mallet`, `phone`).
4. Assemble 3D scenes rapidly using `src/props3d.ts` parametric builders (`stoneArchZ`, `corinthianColumnGeo`, `buildMarketStall`, `buildRoyalBalcony`, `buildStoneBridge`, `buildCastleWallTower`, `buildWorkshopTable`, `buildWoodenCart`, `buildMontgolfierBalloon`, `buildSailingShipHull`, `buildCannonOnCarriage`, `buildSteamBoiler`, `buildTreasureChest`, `buildBarrelCluster`, `buildStreetLantern`, `buildBlueprintDiagram`).
5. **Grounded Anchor Law:** Character rig canvas MUST be `600 x 1000` (`sole = 975`) anchored at `y = 0.0`. Never use `480x760` (which amputates feet). Ground props sit at `y = 0.0`, and background mountains sit at $Z \le -5.0$ with lower skirts below camera frustum.
6. **Snappy Pacing (3.2–3.8 WPS):** Video duration 32–42s, word rate 3.2–3.8 words/sec, sentence gaps 100–160ms. Lock single `instruct` + fixed seed in TTS for voice timbre consistency.
7. Run `voice_align.py` and `build_soundtrack.py` ONLY with `C:\Users\Admin\.faceless-shorts\venv\Scripts\python.exe`.
8. Run `short_qa.py`, `preflight_check.py` and `lint_project.py` ONLY with `C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe`.
9. Keep melodic music silent for `>= 65%` of the short; use scene-matched micro-Foley + expressive multi-voice prosody.
10. Inspect rendered JPEG stills of every shot visually before running `npm run render`, and never finish until `preflight_check.py` and `lint_project.py` print `ALL LINT CHECKS PASSED`!
11. Multi-Tier TTS in `tools/voice_align.py`: 1) Google Colab VoiceStudio T4 GPU (`COLAB_VOICE_URL` in `.env`), 2) ElevenLabs (`ELEVENLABS_API_KEY` in `.env`), or 3) Local Kokoro ($0 offline CPU fallback).
12. Use Headroom (`headroom wrap opencode` / `headroom wrap claude`) to reduce tool output token consumption by 20–57%.
