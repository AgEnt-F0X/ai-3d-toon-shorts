# Antigravity Rules — Ricks-Style 3D Toon Shorts (`Gemini 3.8 Flash` Ready)

Always follow `AGENTS.md` and `skills/ricks-3d-toon-shorts/WEAK_MODEL_PLAYBOOK.md` when creating or editing animated shorts in this workspace.

Quick checklist for `Gemini 3.8 Flash`:
1. Copy `skills/ricks-3d-toon-shorts/templates/short-starter/` structure (`src/`, `tools/`, `audio/`, `data/`, `package.json`, `tsconfig.json`, `index.html`) when starting a new 3D toon short.
2. Use `src/anim.ts` (`saccadeAt`, `idleAlive`, `springImpulse`, `windowCurve`, `rampHold`, `applyBuoyancy`, `applyDropBounce`, `updatePathArrows`) so characters and props have continuous micro-acting and never freeze.
3. Import ready-to-use multi-era costumes from `src/toon.ts` (`ROMAN_SENATOR`, `ROMAN_SOLDIER`, `MEDIEVAL_KING`, `PEASANT_WORKER`, `ROYAL_1700S`, `SCHOLAR_1700S`, `SOLDIER_1700S`, `INDUSTRIAL_BOSS_1800S`, `ENGINEER_1800S`, `GENERAL_1900S`, `SCIENTIST_LAB`, `MODERN_TOURIST`) and articulated props (`sword`, `spyglass`, `quill`, `torch`, `lantern`, `hammer`, `megaphone`, `blueprint`, `scales`, `goblet`, `cane`, `coinbag`, `mallet`, `phone`).
4. Assemble 3D scenes rapidly using `src/props3d.ts` parametric builders (`stoneArchZ`, `corinthianColumnGeo`, `buildMarketStall`, `buildRoyalBalcony`, `buildStoneBridge`, `buildCastleWallTower`, `buildWorkshopTable`, `buildWoodenCart`, `buildMontgolfierBalloon`, `buildSailingShipHull`, `buildCannonOnCarriage`, `buildSteamBoiler`, `buildTreasureChest`, `buildBarrelCluster`, `buildStreetLantern`, `buildBlueprintDiagram`).
5. Run `voice_align.py` and `build_soundtrack.py` ONLY with `C:\Users\Admin\.faceless-shorts\venv\Scripts\python.exe`.
6. Run `short_qa.py` and `lint_project.py` ONLY with `C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe`.
7. Keep melodic music silent for `>= 65%` of the short; use scene-matched micro-Foley + expressive multi-voice Kokoro prosody.
8. Inspect rendered JPEG stills of every shot visually before running `npm run render`, and never finish until `lint_project.py` prints `ALL LINT CHECKS PASSED`!
9. Multi-Tier TTS in `tools/voice_align.py`: 1) Google Colab VoiceStudio T4 GPU (`COLAB_VOICE_URL` in `.env`, see `docs/COLAB_VOICE_SETUP.md` & `notebooks/VoiceStudio_Colab_TTS.ipynb`), 2) ElevenLabs (`ELEVENLABS_API_KEY` in `.env`), or 3) Local Kokoro ($0 offline CPU fallback). Keep all TTS synthesis inside Python in `tools/voice_align.py`.
