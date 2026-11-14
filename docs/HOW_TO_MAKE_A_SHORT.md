# 🎬 How to Make a New Short

This is a step-by-step guide to creating a new faceless animated short using the **ricks-3d-toon-shorts** pipeline. Follow every step in order.

---

## Step 0: Choose a Factoid

Pick a real, verifiable historical fact that is:
- **Counterintuitive** — the reader would not expect it
- **Concrete** — involves real money, real danger, real consequences (not vague)
- **Paradoxical** — can be stated as a contradiction in 6–8 words
- **Visually storytellable** — has at least 3 distinct visual moments

**Good examples:**
- "France tested if sky air was lethal by sending a sheep to altitude" (1783)
- "Sir Christopher Wren built pillars that touch nothing" (1689)
- "The British Navy once used beer as currency for sailors" (18th c.)

**Bad examples:**
- "Napoleon was short" (not specific enough, also inaccurate)
- "Ancient Rome had running water" (not paradoxical)

---

## Step 1: Write the Script

Create `script.json` following the 8-beat structure:

```
Beat 1: hook       — Paradox in ≤ 10 words. Concrete stakes. First 6 words must hook.
Beat 2: setting    — Historical context. When, where, who.
Beat 3: rage       — A character outburst (shout, panic, demand).
Beat 4: build      — Stakes escalate. What did they do about it?
Beat 5: action     — The main event / consequence.
Beat 6: pivot      — "You see, ..." — the mechanism reveal setup (night lighting).
Beat 7: reveal     — The actual twist / trick.
Beat 8: loop_tail  — Open grammatical connector → flows into Beat 1.
```

**Loop seal check:** Read Beat 8 → pause → read Beat 1. Does it flow naturally? ✅

Copy the script template from `skills/ricks-3d-toon-shorts/templates/` and fill it in.

---

## Step 2: Copy the Project Template

```powershell
# Copy the clean short-starter template (contains anim.ts, multi-era wardrobe & props3d kit)
Copy-Item -Recurse "skills/ricks-3d-toon-shorts/templates/short-starter" "shorts/YOUR-SHORT-NAME"
cd "shorts/YOUR-SHORT-NAME"

# Update package.json name and render filename
# Update script.json with your new 8-beat script
# Update index.html <title> to match your short's title
```
# Update script.json with your new script
```

---

## Step 3: Design the World

Edit `src/world.ts`:

1. **Choose a setting** matching the historical period (architecture, landscape, props)
2. **Build the geometry** using Three.js primitives (BoxGeometry, CylinderGeometry, etc.)
3. **Add toon materials** using `makeToonMat()` from `toon.ts`
4. **Add procedural textures** using `paint.ts` canvas functions (wood grain, stone, fabric)
5. **Per-shot updates** — implement `update(frame, shot)` to reposition props per shot

**World checklist:**
- [ ] No flat boring backdrop — use depth, parallax layers
- [ ] Sky gradient changes per lighting state (day/night/golden)
- [ ] At least one animated prop (blowing curtain, flickering torch, floating balloon)
- [ ] Architecture fits the era (Gothic arches ≠ 1900s factory)

---

## Step 4: Design the Cast

Edit `src/cast.ts`:

For each named character:

```typescript
function buildCharacterName(scene: THREE.Scene) {
  const group = new THREE.Group();

  // Body (period-dressed)
  const body = new THREE.Mesh(new THREE.BoxGeometry(...), mBodyMat);

  // Head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.55, 0.52), mFaceMat);

  // Eyes (sharp pupils — NOT googly circles)
  const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.08), mWhite);
  const pupil  = new THREE.Mesh(new THREE.SphereGeometry(0.04), mBlack);
  pupil.position.set(0, 0, 0.065);

  // V-shaped brows
  // Rectangular teeth

  // Period accessories (wig, cravat, pocket watch, apron...)

  scene.add(group);
  return { group, head, eyeL, eyeR, mouth, ... };
}
```

**Character rules:**
- Sharp pupils on white sclera (never large circle eyes)
- V-brows for emotion
- Rectangular gridded teeth
- Era-appropriate costume (wigs, fur lapels, cravats for 1600s–1700s)
- Progressive gag properties (`purpleLevel`, `sweatLevel`, etc.)
- Eye-dart saccades (random micro-rotations every 8–12 frames)

---

## Step 5: Plan the Shot List

Edit `src/story.ts`:

Each shot = one script line. 8 lines = 8 shots.

```typescript
const SHOTS: Shot[] = [
  { startFrame:   0, endFrame:  85, cam: [1.2, 3.8, -5.2], target: [0, 3.2, 2.0], fov: 55 },
  { startFrame:  85, endFrame: 170, cam: [...], target: [...], fov: 50 },
  // ...
  { startFrame: 600, endFrame: 686, cam: [1.2, 3.8, -5.2], target: [0, 3.2, 2.0], fov: 55 }, // must match shot 1 cam for loop!
];
```

**Shot rules:**
- Shot 8 camera end position MUST match Shot 1 camera start position (loop seal)
- Each shot should have a distinct angle (don't just dolly/zoom the same POV 8 times)
- Favour: over-shoulder, low-angle hero, Dutch tilt for tension, wide establishing
- Never let a prop block the character's face

---

## Step 6: Configure Voice Prosody

Edit `script.json` per-line voice params:

```json
{
  "id": 1,
  "voices": { "am_michael": 0.90, "am_puck": 0.10 },
  "speed": 1.26,
  "pitch_semi": 1.0,
  "gain_db": 1.2,
  "gap": 0.10
}
```

**Prosody guide:**
- `hook` beat: `speed 1.25–1.30`, `pitch_semi +1.0`, `gain_db +1.2` (punchy and urgent)
- `pivot` beat: `speed 1.18–1.22`, `pitch_semi -0.5` to `-0.8`, `gain_db -0.3` (intimate)
- `rage` beat: Use `am_fenrir` 90%+, `pitch_semi +2.0`, `gain_db +2.0` (booming)
- `loop_tail` beat: Match `hook` prosody (smooth energy transition for loop)

---

## Step 7: Generate Voice (ElevenLabs Native Emotion or Kokoro Fallback)

Set `ELEVENLABS_API_KEY` for ultra-expressive ElevenLabs voice synthesis (native emotion tags, line-to-line request stitching, and loop inflection):
```powershell
$env:ELEVENLABS_API_KEY = "your-api-key"
C:\Users\Admin\.faceless-shorts\venv\Scripts\python.exe tools/voice_align.py
```
If `ELEVENLABS_API_KEY` is not set, `tools/voice_align.py` automatically falls back to local Kokoro TTS.

Listen to `data/voice.wav`. Check:
- [ ] No clipping
- [ ] Voices sound distinct per line
- [ ] Pacing feels right (not too fast, not dragging)
- [ ] The loop tail sounds like it could flow back into the hook

---

## Step 8: Mix Soundtrack

Edit `data/cues.md` to place Foley cues at the right word-level timestamps.

```powershell
C:\Users\Admin\.faceless-shorts\venv\Scripts\python.exe tools/build_soundtrack.py
```

Check:
- [ ] Music is sparse (≥ 65% silence on music track)
- [ ] Foley is scene-appropriate (not random)
- [ ] Final mix hits −14 LUFS / −1.2 dBTP

---

## Step 9: Lint

```powershell
C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe tools/lint_project.py
```

**Must print:** `ALL LINT CHECKS PASSED (100% READY!)`

Fix every error before proceeding. Common fixes:
- `shots.json` flash field must be `[startFrame, endFrame]` list (not a single int)
- All `data/` files must exist
- `TOTAL_FRAMES` in `main.ts` must match total frame count

---

## Step 10: Preview Stills

```powershell
npm run build
npm run stills
```

**Inspect every JPEG in `review/`:**
- [ ] Characters are visible and in frame
- [ ] No props blocking faces
- [ ] Lighting is correct per shot (day/night/golden)
- [ ] Eyes have pupils (not googly circles)
- [ ] Period costumes look right

**Fix issues in `world.ts`, `cast.ts`, or `story.ts`, then re-run stills.**

---

## Step 11: Full Render

Only when stills look perfect:

```powershell
npm run render
```

This takes ~5–15 minutes depending on your GPU.

Output: `renders/YOUR-SHORT-NAME.mp4`

---

## Step 12: Post-Render QA

```powershell
C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe tools/short_qa.py
```

All checks must pass:

| Check | Target |
|-------|--------|
| Loudness | −14 LUFS / −1.2 dBTP |
| Voice/Bed margin | ≥ 20 dB |
| Loop seal | < 0.01 pixel diff |
| Black frames | 0 |
| Frozen frames | 0 |

---

## Step 13: Publish

```powershell
# Add to repo
git add shorts/YOUR-SHORT-NAME/
git commit -m "feat: add YOUR-SHORT-NAME short"

# Upload video separately (too large for git)
# Options: Google Drive, YouTube unlisted, R2, S3, etc.
# Update docs/RENDERS.md with the download link
```

---

## ✅ Checklist Summary

```
[ ] Verifiable factoid with 3+ visual moments
[ ] 8-beat script with seamless loop
[ ] World: period setting, animated props, no flat backdrop
[ ] Cast: sharp pupils, V-brows, rectangular teeth, period costumes
[ ] Shot list: 8 distinct angles, shot 8 cam = shot 1 cam
[ ] Voice: distinct prosody per beat, no clipping
[ ] Audio: ≥ 65% music-free, −14 LUFS, ≥ 20 dB voice/bed
[ ] lint_project.py → ALL PASSED
[ ] Stills: visually inspected, all shots correct
[ ] npm run render
[ ] short_qa.py → all checks pass
```
