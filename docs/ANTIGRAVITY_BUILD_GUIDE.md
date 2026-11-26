# ANTIGRAVITY BUILD GUIDE — new Ricks-style 3D toon short

Put this file in the repo at `docs/ANTIGRAVITY_BUILD_GUIDE.md`. The build prompt tells Antigravity to read it.
It does not re-teach the `ricks-3d-toon-shorts` skill. It covers only what is missing for a NEW short:
assets, characters, voice, timing, verification, and keeping the machine usable.

Reference project for everything below: `shorts/bridge-whistle-short/` (newest, largest kit).
Older references: `shorts/wren-pillars-short/`, `shorts/balloon-sheep-short/`.

---

## 0. Traps found in the repo (read before touching anything)

These were found by reading the code. Antigravity must re-confirm each one in the files before relying on it.

| # | Trap | Where | What to do |
|---|------|-------|------------|
| T1 | If EVERY line in `script.json` has `target_slot`, `voice_align.py` forces `exact_dur = 39.50` and `total_frames = 1185`. | `tools/voice_align.py` (`has_slots` branch) | Do NOT use `target_slot` in the new script. Let the real TTS length decide the duration. |
| T2 | `render_micro_foley` returns NO cues if `len(lines) < 8`. | `audio/build_soundtrack.py` | Keep exactly 8 beats, or rewrite the function for N beats. Default: keep 8. |
| T3 | All foley cues in the example are hard-coded to the bridge story (stomps, bolt snap, swing, hammer). | `audio/build_soundtrack.py` | Rewrite every cue for the new story. Lock cues to WORD timestamps (section D.3), not line-start offsets. |
| T4 | `TOTAL`, `SHOTS[].a/b`, `LOOP_XFADE_START`, `FLASH_AT` are hard-coded numbers. | `src/story.ts` | After every voice generation run `tools/sync_shots.py` (section D.1) and copy the printed numbers into `story.ts`. |
| T5 | Characters, positions and effects are hard-coded per shot inside `stageAt`. | `src/cast.ts` | Rewrite `stageAt` per shot for the new story. Keep the helpers (`addChar`, `lidAt`, `q`, `tier`). |
| T6 | In the Colab voice tier only `text` and `speed` are sent to the model. `voices` and `pitch_semi` are ignored there. `gain_db` and the emotion envelope still apply afterwards. | `tools/voice_align.py` (`synth_line_colab`) | Check which TTS tier is active before tuning. Pitch and voice-blend tuning only works on the local Kokoro tier. |
| T7 | `shape_emotion_envelope` only knows 5 emotions: `urgent_hook`, `rising_tension`, `character_shout`, `intimate_reveal`, `loop_connector`. Any other name gets a flat envelope. | `tools/voice_align.py` | Use those names, or add new ones (section C.4). |
| T8 | `lint_project.py` checks structure (hook length, loop ending, voice variety, wiring). It does NOT check how the video looks. | `tools/lint_project.py` | Visual checks are manual: stills, contact sheet, screen-space audit (section E). |
| T9 | The `.mp4` files in the repo zips are Git LFS stubs (133 bytes). | `shorts/*/renders/` | Don't try to play them. Render your own. |
| T10 | The example scripts' facts were NOT verified. (Example: the bridge script says 60 soldiers and 40 men chest-deep, while the sources I checked disagree on the soldier count and don't support the "40 men" figure.) | `script.json` of the examples | Copy the STYLE of the examples, never their facts. All facts come only from the new Fact Ledger. |
| T11 | Paths are hard-coded to `C:\Users\Admin\...`. | `AGENTS.md`, playbook | Use them on this machine. They are correct here. |

---

## A. ASSETS — reuse and create

### A.1 Reuse (check this list first, build new only if nothing fits)

**Procedural 3D builders** (`src/props3d.ts`, all return `THREE.Group`):

| Need | Builder |
|------|---------|
| Arch / column | `stoneArchZ`, `corinthianColumnGeo` |
| Market / street | `buildMarketStall`, `buildStreetLantern`, `buildBarrelCluster`, `buildWoodenCart` |
| Rooms / buildings | `buildRoyalBalcony`, `buildCouncilChamberProps`, `buildCastleWallTower`, `buildStoneBridge` |
| Work / tools | `buildWorkshopTable`, `buildArchitectScaffold`, `buildSteamBoiler`, `buildTreasureChest` |
| Vehicles / big props | `buildMontgolfierBalloon`, `buildSailingShipHull`, `buildCannonOnCarriage` |
| Cutaway arrows ("You see,") | `buildBlueprintDiagram(waypoints, arrowCount)` -> `{ group, arrows, points }` |
| Bridge story kit | `buildSuspensionBridge`, `buildRiverChannel`, `buildPlaygroundSwing`, `buildWarningSignPost` |

**Textures** (`src/paint.ts`, canvas-painted, cached by key): `planksHD`, `beamHD`, `stoneHD`, `cobbleHD`, `roofHD`, `grassHD`, `brick`, `facadeHD`, `chainHD`, `water*`, `cloudHD`. Use `ctex(key, w, h, draw)` for a new texture; `rep(texture, x, y)` to tile it.

**Materials**: ALWAYS `twoTone(new THREE.MeshLambertMaterial({ color, map }))` from `./shade`. Anything glowing, sky, clouds, characters and FX must be on layer `NOINK` (from `./ink`) so the ink pass does not outline it.

**GLB models**: `loadCC0Glb(url, targetHeight)` (async, returns `null` on failure, re-materials everything to `twoTone`, snaps the base to y = 0). Existing models: `assets/models/grass-trees-tall.glb`, `assets/models/pavement-fountain.glb` (+ `assets/models/Textures/colormap.png`). New GLBs must be CC0; write the source and license into the short's README. The capture server serves the project root, so use `./assets/models/<file>.glb`.

```ts
// Boot-time loading pattern (world constructor is synchronous, so load in an async init)
const glb = await loadCC0Glb("./assets/models/grass-trees-tall.glb", 3.2);
if (glb) { glb.position.set(-4, 0, -6); root.add(glb); }
else console.warn("GLB failed to load, falling back to procedural stand-in");
```
Before using a GLB: read `src/main.ts` and confirm the boot sequence waits for it (otherwise early frames render without it).

### A.2 Create a new asset (procedural builder pattern)

Add it at the end of `src/props3d.ts`. Units are meters. Characters are ~2.15 m tall, head centre ~1.62 m.

```ts
// EXAMPLE ONLY. Replace the shape with the real object from the Fact Ledger.
export function buildExampleCan(x = 0, z = 0): THREE.Group {
  const g = new THREE.Group();
  const mBody = twoTone(new THREE.MeshLambertMaterial({ color: "#c8463c" }));
  const mCap  = twoTone(new THREE.MeshLambertMaterial({ color: "#2b2f3a" }));
  const mGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.8, 0.85), fog: false });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.0, 20), mBody);
  body.position.y = 0.5;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 0.14, 20), mCap);
  cap.position.y = 1.07;
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), mGlow); // glowing marker
  core.position.y = 1.2;
  core.layers.set(NOINK);

  g.add(body, cap, core);
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.position.set(x, 0, z);
  return g;
}
```

Wire it into `src/world.ts` (same four touch points the bridge short uses for `signPost`):

```ts
// 1) import at the top:        import { buildExampleCan } from "./props3d";
// 2) field in class World:     exampleCan: THREE.Group;
// 3) in constructor, next to   this.signPost = buildWarningSignPost(...); R.add(this.signPost.group);
this.exampleCan = buildExampleCan(0, -4);
R.add(this.exampleCan);
// 4) in update(id, f, cam, scene), next to  this.signPost.group.visible = id === 7 || id === 8;
this.exampleCan.visible = id === 2 || id === 3;      // only in the shots that use it
```

Rules for every new asset:
1. One builder per object, with a one-line comment saying what real thing it is and which Fact Ledger row it comes from.
2. No black borders painted on UV edges (the ink pass already inks 3D edges). Paint seams as soft dark tints.
3. Signs, labels and diagram text use unlit materials so side-lighting cannot turn them grey.
4. Nothing within 2 m of the lens unless it reads as a clear silhouette.
5. On-screen text (numbers, labels, pills) must match the Fact Ledger wording exactly.
6. After adding an asset: render stills of every shot that uses it, from both the first and last frame of the shot, and check position, scale, clipping and ink.

---

## B. CHARACTERS — reuse, create, expressions and emotions

### B.1 Reuse
Outfits are `Outfit` presets in `src/toon.ts`: `ROMAN_SENATOR`, `ROMAN_SOLDIER`, `MEDIEVAL_KING`, `PEASANT_WORKER`, `ROYAL_1700S`, `SCHOLAR_1700S`, `SOLDIER_1700S`, `NAVAL_CAPTAIN_1700S`, `REDCOAT_SOLDIER`, `REDCOAT_SERGEANT`, `BRITISH_OFFICER`, `INDUSTRIAL_BOSS_1800S`, `INDUSTRIAL_TYCOON_1800S`, `ENGINEER_1800S`, `GENERAL_1900S`, `SCIENTIST_LAB`, `MODERN_TOURIST`, plus `WREN`, `MAYOR`, `MASON`, and the generators `councillor(v)` and `tourist(v)` for crowd variety.
Reuse the same outfit + the same `seed` number for a character that appears in several shots, so the face and head shape stay identical.

### B.2 Create a new character (new outfit)

```ts
// EXAMPLE ONLY. Dress to the era and job from the Fact Ledger.
export const EXAMPLE_ERA_OUTFIT: Outfit = {
  jacket: "#3b4a5a", vest: "#c9b27c", pants: "#2c2a33", boots: "#1b1618",
  hat: "bowler_hat", cravat: true, pocketChain: true, moustache: "#2a1d14", build: "adult",
};
```
- Valid `hat` values are the `HatKind` union at the top of `toon.ts`. A NEW hat kind needs a new drawing branch inside `drawCharacter`: find where `"shako_1831"` is drawn and copy that branch.
- `build`: `"adult"` (3.5 head-heights), `"stout"`, `"kid"`.
- Pick 3 to 4 era details per character (hat, cravat, vest, chain, apron, camera strap, epaulettes).
- Heads: pure white `#fbf9f6`, ink `#241726`, sharp pupils, V-brows, gridded teeth, never googly eyes.

### B.3 Place a character in a shot (inside `stageAt` in `src/cast.ts`)

```ts
const sac = saccadeAt(t, 301, 0.0, -0.1);              // eye darts, unique seed per character
addChar(out, cam, mode, "hero3", 301, EXAMPLE_ERA_OUTFIT, 0.0, BANK_Y, -3.5, {
  mode: "stand",                                       // "stand" | "walk" | "stomp"
  expr: exprTimeline(f, HERO_EXPR),                    // see B.5
  talk: isSpeaking ? vTalk : 0,                        // lip-sync only while THIS character speaks
  look: sac.look, lookY: sac.lookY,
  blink: lidAt(t, 301),
  purpleLevel: 0, prop: null, facing: 0,
}, 1);
```
Standing extras must stay still. Only cued characters move.

### B.4 Expression library (`type Expr` in `toon.ts`)

| Expr | Face (eyes / brow / mouth) | Use for |
|------|----------------------------|---------|
| `neutral` | lid / flat / dash | listening, deadpan default |
| `smirk` | lid / slightly raised / smirk | knowing, plotting |
| `sly` | slit+lid / raised / smirk | scheming, about to trick someone |
| `smile` | happy arcs / soft / smirk | friendly, relieved |
| `grin` | happy arcs / up / grin | pleased, winning |
| `laugh` | squeezed / up / laugh | mocking, big laugh |
| `proud` | happy arcs / soft / smirk | payoff, "told you so" |
| `stern` | lid / lowered / frown | disapproval, authority |
| `rage` | dots / steep V / teeth | shouting, with `purpleLevel` rising 0 to 1 |
| `alarm` | dots / raised / oval | sudden danger, "oh no" |
| `awe` | dots / raised / oval | seeing the hidden mechanism |
| `nervous` | dots / worried / wave | doubt, sweating |

Emotion to expression to extra effect (FX helpers exist in `toon.ts`):

| Scene emotion | Expr | Extras |
|---------------|------|--------|
| Hook / intrigue | `smirk` or `sly` | none |
| Rising worry | `nervous` then `alarm` | `fxSweatDrops`, `fxQuestionMarks` |
| Anger / outburst | `stern` then `rage` | `purpleLevel` ramp over ~20 frames (`rampHold`), `fxSteam` at the temples |
| Shock / impact | `alarm` | `fxShockLines`, `fxSplashBurst`, `fxBoltSnapSpark` or `fxBurst` |
| Discovery / "You see," | `awe` | glowing HDR arrows, night-blue light |
| Trick works / payoff | `proud` or `grin` | `fxCoinSparkle` if money is involved |
| Loop tail | `smile` or `smirk` | camera glides back to `LOOP_CAM_*` |

Available FX: `fxSteam`, `fxSquiggle`, `fxCameraFlash`, `fxBurst`, `fxSweatDrops`, `fxQuestionMarks`, `fxShockLines`, `fxCoinSparkle`, `fxGapBadge`, `fxWhistleNotes`, `fxSplashBurst`, `fxBoltSnapSpark`.
Held props (`PropKind`): `scroll`, `ruler`, `pointUp`, `cheer`, `cane`, `coinbag`, `mallet`, `phone`, `sword`, `spyglass`, `quill`, `torch`, `lantern`, `hammer`, `megaphone`, `blueprint`, `scales`, `goblet`, `musket`.

Add a NEW expression (copy the nearest existing entry, change ONE number at a time, render a still after each change):

```ts
// toon.ts
export type Expr = /* existing members */ | "worry";
// inside const FACE: Record<Expr, ...> = { ... }
worry: { eye: ["dot", "dot"], brow: [-4, 2], mouth: "wave" },
```
`FACE` is a `Record<Expr, ...>`, so the compiler forces an entry for every member of the union. Run `npm run check` after the edit.

### B.5 Time expression changes to the voice (reaction leads the word by 2 frames)

```ts
// cast.ts (needs: import { Expr } from "./toon")
const LEAD_F = 2; // reaction swap starts 2 frames BEFORE the spoken word
export const exprTimeline = (f: number, tl: [number, Expr][], fallback: Expr = "neutral"): Expr => {
  let e = fallback;
  for (const [fr, ex] of tl) if (f + LEAD_F >= fr) e = ex;
  return e;
};
// Frames come from data/words.txt (first frame of the trigger word), never guessed:
const HERO_EXPR: [number, Expr][] = [[0, "smirk"], [212, "alarm"], [301, "rage"]];
```
An expression swap must also trigger a blink (`lidAt(t, seed, swapTimes)`; its third parameter is the list of swap times in seconds).

---

## C. VOICE — pitch, speed, level and emotion per line

### C.1 Which tier is running (check first)
`tools/voice_align.py` picks in this order: (1) Colab VoiceStudio if `COLAB_VOICE_URL` is in `.env`, (2) ElevenLabs if `ELEVENLABS_API_KEY` is set, (3) local Kokoro. See trap T6: only Kokoro honours `voices` and `pitch_semi`.

### C.2 Per-line parameters in `script.json` (no `target_slot`)

```json
{
  "id": 1, "beat": "hook", "light": "day", "emotion": "urgent_hook", "speaker": "narrator",
  "voices": { "am_michael": 0.90, "am_puck": 0.10 },
  "speed": 1.20, "pitch_semi": 0.9, "gain_db": 1.2, "gap": 0.04,
  "text": "..."
}
```
Starting values from the repo playbook (tune by ear on one line first):

| Beat | `emotion` | voices | speed | pitch_semi | gain_db |
|------|-----------|--------|-------|-----------|---------|
| 1 Hook | `urgent_hook` | michael .90 / puck .10 | 1.18-1.24 | +0.9 to +1.1 | +1.2 |
| 2 Setup | `rising_tension` | michael .92 / puck .08 | 1.24 | +0.4 | +0.4 |
| 3 Outburst (character) | `character_shout` | fenrir .92 / michael .08 | 1.20-1.22 | +1.6 to +2.2 | +2.0 |
| 4 Escalation | `ultimatum_sly` | michael .92 / puck .08 | 1.22-1.24 | +0.2 to +0.4 | +0.3 |
| 5 Action | `mock_triumph` | michael .88 / puck .12 | 1.24 | +1.0 | +1.0 |
| 6 "You see," | `intimate_reveal` | michael .92 / onyx .08 | 1.14-1.20 | -0.8 | -0.3 |
| 7 Payoff | `sly_punch` | michael .90 / puck .10 | 1.16-1.22 | +0.6 | +0.9 |
| 8 Loop tail | `loop_connector` | michael .88 / puck .12 | 1.19-1.24 | +1.0 | +1.0 |

Rules: primary voice weight >= 0.88 (two voices at equal weight chorus). Never add a dry copy under a pitch-shifted voice or use STFT pitch shifting (echo). Pace target 3.65 to 3.90 words per second. Gaps between lines 0.04 to 0.14 s.

### C.3 What each knob does
- `speed`: faster for urgency, slower for the intimate "You see," reveal.
- `pitch_semi` (Kokoro only): higher for excitement/shouting, lower for secrets and explanations. Stay inside -0.8 to +2.2.
- `gain_db`: loudness per line. Shouts up to +2.0, reveal slightly under 0.
- `emotion`: selects the volume envelope (T7).
- Output is later mastered to -14.0 LUFS; do not push levels in the script to compensate.

### C.4 Optional: add emotions and a gentle per-emotion tone shaping
Test any addition by listening to ONE line before applying it to all.

```python
# tools/voice_align.py
# 1) extend shape_emotion_envelope with new names, e.g.:
#    elif emotion == "alarm_gasp":
#        env = 1.10 - 0.10 * u            # loud start, fades
# 2) optional zero-phase brightness tilt (zero-phase = no echo). Small values only.
from scipy import signal
def emotion_tilt(x, emotion, sr):
    amount = {"character_shout": 0.15, "urgent_hook": 0.08, "intimate_reveal": -0.10}.get(emotion, 0.0)
    if amount == 0.0:
        return x
    sos = signal.butter(2, 2500, btype="highpass", fs=sr, output="sos")
    return x + amount * signal.sosfiltfilt(sos, x)
# call it right after shape_emotion_envelope(...) for the same line.
```

### C.5 Voice checks after generation
1. `data/words.txt` exists and every word has a frame.
2. Words per second between 3.3 and 4.2 (`sync_shots.py` prints this).
3. Total duration between 40 and 50 s.
4. No line has a long silent tail; no two lines overlap.
5. Listen for echo or chorus on the first 3 lines.

---

## D. TIMING AND EVENTS

### D.1 Order of operations (never skip a step)
1. `script.json` (approved script, 8 beats, no `target_slot`).
2. `voice_align.py` creates `voice.wav`, `words.json`, `words.txt`, `lines.json`, `voice_env.json`.
3. `sync_shots.py` (below) prints the new `TOTAL` and shot frames, and writes `data/shots.json`.
4. Update `src/story.ts` (`TOTAL`, each `SHOTS[i].a/.b`, `LOOP_XFADE_START = TOTAL - 18`, `FLASH_AT`).
5. Rewrite `stageAt` and the camera per shot using the event sheet (D.2).
6. Rewrite foley cues locked to words (D.3), then `build_soundtrack.py`.
7. `npm run check`, stills, contact sheet, audits (section E).
8. Draft render at low priority (section F), review, then final render.

Save as `tools/sync_shots.py`:

```python
"""Reads data/lines.json (from voice_align.py) and prints/writes the shot timing the story code needs."""
import json, sys
from pathlib import Path

P = Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()
meta = json.load(open(P / "data" / "lines.json", encoding="utf-8"))
words = json.load(open(P / "data" / "words.json", encoding="utf-8"))
fps, total, L = meta["fps"], meta["total_frames"], meta["lines"]

starts = [0] + [round(l["start"] * fps) for l in L[1:]]
ends = starts[1:] + [total]
shots = [{"id": i + 1, "beat": l["beat"], "f0": a, "f1": b, "dur": b - a, "light": l["light"]}
         for i, (l, a, b) in enumerate(zip(L, starts, ends))]
(P / "data" / "shots.json").write_text(json.dumps(shots, indent=2), encoding="utf-8")

print(f"TOTAL = {total}  ({total / fps:.2f} s)   words = {len(words)}   wps = {len(words) / (total / fps):.2f}")
print(f"LOOP_XFADE_START = {total - 18}")
for s in shots:
    print(f'  {{ id: {s["id"]}, a: {s["f0"]}, b: {s["f1"]}, light: "{s["light"]}" }},   // {s["beat"]}, {s["dur"] / fps:.1f}s')

warn = []
if not 40 <= total / fps <= 50: warn.append("duration outside 40-50 s")
if not 3.3 <= len(words) / (total / fps) <= 4.2: warn.append("words/sec outside 3.3-4.2")
for s in shots:
    if s["dur"] < 45: warn.append(f'shot {s["id"]} shorter than 1.5 s')
    if s["dur"] > 150: warn.append(f'shot {s["id"]} longer than 5 s (add a camera move or a second visual event)')
print("WARNINGS: " + ("; ".join(warn) if warn else "none"))
```
Run with the venv Python (or the 3.12 Python; it only needs the standard library).

### D.2 Event sheet (fill this in BEFORE writing any scene code; keep it in `data/events.md`)

| Beat / shot | Frames | Spoken words (trigger word to frame) | Light | Camera (start to end, move type) | Characters + expr changes (frame) | Assets visible | FX | SFX cues (word-locked) |
|-------------|--------|---------------------------------------|-------|----------------------------------|-----------------------------------|----------------|----|------------------------|

Rules:
- One new visual event at least every 3 to 5 seconds. Never an empty shot.
- Camera never rests: slow push-in on holds (0.15 to 0.35 percent per frame), 18 to 40 frame smootherstep glides between positions, a short impact shake only on impacts.
- Prefer travelling camera or a 6 to 8 frame crossfade over hard cuts. One 4-frame white flash after the hook is allowed.
- Lighting arc: day (setup and escalation), night-blue at "You see," (explanation), golden sunset (payoff and loop).
- The last shot ends gliding back to `LOOP_CAM_POS/LOOK/FOV` (frame 0) and crossfades the last 18 frames into shot 1 (`frameOverride: 0`). The last spoken word is an open connector that reads into the first word.

Safe framing (from the playbook; character height 2.15 m, head centre ~1.62 m):

| Shot | Distance | cam y | look y | fov |
|------|----------|-------|--------|-----|
| Waist-up, single | 3.2 to 3.8 m | 1.58 | 1.48 | 37-39 |
| Two-shot (x = +/-0.75) | 4.7 to 5.3 m | 1.60 | 1.48 | 41-43 |
| Wide room | 6.5 to 8.5 m | 1.7-2.4 | 1.8-2.3 | 43-46 |
| Macro close-up | 2.4 to 2.7 m | obj y - 0.08 | obj y | 36-38 |

### D.3 Lock sound cues to words (not to line offsets)

```python
# audio/build_soundtrack.py
import json
WORDS = json.load(open(data_dir / "words.json", encoding="utf-8"))   # pass into render_micro_foley

def word_time(words, line_idx, token, nth=0):
    """Start time (s) of the nth occurrence of `token` in zero-based line `line_idx`."""
    strip = lambda s: s.lower().strip(".,!?\"'-—:;")
    hits = [w for w in words if w["line"] == line_idx and strip(w["w"]) == strip(token)]
    if len(hits) <= nth:
        raise ValueError(f"word '{token}' #{nth} not found in line {line_idx}")  # fail loudly, never guess
    return hits[nth]["s"]

# usage inside render_micro_foley (cue(t, name, desc, signal, gain, pan)):
# cue(word_time(WORDS, 4, "snap") - 0.02, "bolt_snap", "Bolt shears", S.bolt_snap(r), 0.48, -0.35)
```
Music: >= 65 percent of the video with NO melodic music; a quiet pad only on the "You see," beat; everything else is sparse foley. Master -14.0 LUFS, <= -1.2 dBTP. Edit `render_micro_foley` first, then `render_sparse_music`.

---

## E. VERIFICATION — frame by frame, code by code

Run after EVERY task (a task = one asset, one character, one shot, one audio cue group), not just at the end.

### E.1 Code checks
1. `npm run check` (TypeScript build, WebGL boot, no console errors).
2. `python tools/lint_project.py .` must print `ALL LINT CHECKS PASSED (100% READY)!` before any render.
3. Re-read the diff of the files you just changed. Look for: wrong shot id, wrong frame range, hard-coded old-story numbers, leftover names from the bridge story, missing `.visible` toggles, assets left visible in the wrong shots.

### E.2 Frame checks (render stills, then LOOK at each image)
For every shot render at least: first frame, middle frame, last frame, and every expression-change frame.

```
node tools/capture.mjs stills review/s "0,60,118,119,200,257,258"      # example frames; use the real shot boundaries
node tools/capture.mjs sheet review/sheet.jpg 15                       # contact sheet every 15 frames
```
Checklist per image:
- Subject fully inside the 9:16 frame, no cropped heads or props.
- Nothing clipping into walls; camera not inside geometry; no mystery blob at an edge.
- Caption band (about y = 1335 px of 1920, confirm in `captions.ts`) does not cover a face or the key object.
- Characters grounded (feet on the surface, contact shadow present), correct scale to the props around them.
- Ink outlines present on the 3D world, not on characters, sky or FX.
- Expression matches the word being spoken at that frame (compare with `data/words.txt`).
- Lighting matches the beat (day / night-blue / golden).
- No double outlines, no black frames, no frozen spans.

### E.3 Automatic screen-space audit (add to `src/` and call from `main.ts`)
Catches off-frame and caption-overlap problems without eyeballing every frame. Add it next to `frameJpeg` in the `OP` object in `main.ts`, so `capture.mjs` can call `OP.audit(f)`; read `main.ts` first and adapt names.

```ts
import * as THREE from "three";

const _box = new THREE.Box3();
const _v = new THREE.Vector3();

export type Item = { name: string; obj: THREE.Object3D; mustBeFullyInFrame?: boolean };
export const CAPTION_BAND: [number, number] = [1270 / 1920, 1420 / 1920]; // confirm against captions.ts

/** Screen bounds in 0..1 (x left to right, y top to bottom). Returns null if empty or behind the camera. */
export function screenBox(obj: THREE.Object3D, cam: THREE.Camera) {
  _box.setFromObject(obj);
  if (_box.isEmpty()) return null;
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, behind = false;
  for (const x of [_box.min.x, _box.max.x]) for (const y of [_box.min.y, _box.max.y]) for (const z of [_box.min.z, _box.max.z]) {
    _v.set(x, y, z).project(cam);
    if (_v.z > 1) behind = true;
    const sx = _v.x * 0.5 + 0.5, sy = 1 - (_v.y * 0.5 + 0.5);
    minX = Math.min(minX, sx); maxX = Math.max(maxX, sx); minY = Math.min(minY, sy); maxY = Math.max(maxY, sy);
  }
  return behind ? null : { minX, maxX, minY, maxY };
}

export function auditFrame(f: number, items: Item[], cam: THREE.Camera): string[] {
  const out: string[] = [];
  for (const it of items) {
    if (!it.obj.visible) continue;
    const b = screenBox(it.obj, cam);
    if (!b) { out.push(`f${f} ${it.name}: behind camera or empty`); continue; }
    if (it.mustBeFullyInFrame && (b.minX < 0 || b.maxX > 1 || b.minY < 0 || b.maxY > 1))
      out.push(`f${f} ${it.name}: leaves the frame (${b.minX.toFixed(2)}..${b.maxX.toFixed(2)}, ${b.minY.toFixed(2)}..${b.maxY.toFixed(2)})`);
    if (it.mustBeFullyInFrame && b.maxY > CAPTION_BAND[0] && b.minY < CAPTION_BAND[1] && (b.maxX - b.minX) > 0.35)
      out.push(`f${f} ${it.name}: sits under the caption band`);
  }
  return out;
}
```
Character cards are billboard meshes, so register the actor meshes as items too, with `mustBeFullyInFrame: true` for the speaking character. Sweep every 5th frame in `check`; the output must be empty (or each warning explained).

### E.4 Audio checks
After `build_soundtrack.py`: read `data/cues.md`. Every cue frame must match the word it was meant for in `words.txt` (within 2 frames). Then run `tools/short_qa.py renders/<name>.mp4 review/qa data/shots.json`: no black frames, no frozen spans of 12+ frames, -14.0 LUFS (+/-0.4), loop seal under 0.01.

### E.5 Definition of done
All of E.1 to E.4 pass; every Fact Ledger claim appears with the same wording on screen and in the voice; duration 40 to 50 s; last line loops into the first; Antigravity lists any known imperfection instead of hiding it.

---

## F. KEEP THE MACHINE USABLE (other tasks are running)

1. One heavy process at a time: never run two renders, or a render plus a contact sheet, together.
2. Do all checks with stills and the contact sheet (a few frames). Do NOT render the full video until the stills pass.
3. Run heavy commands at below-normal priority. Child processes inherit it when started this way (Windows `cmd`):

```bat
:: open ONE low-priority terminal and run everything from it
start "" /BELOWNORMAL cmd /k

:: or run a single command at low priority and wait for it
start "" /BELOWNORMAL /B /WAIT cmd /c "npm run render -- --draft"
```
   (`--draft` = ultrafast encode, crf 26, supported by `capture.mjs`.) Not tested on this PC; if `start` complains, open the low-priority terminal first and run commands in it.
4. Optional throttle in `tools/capture.mjs`, in the `video` frame loop, after each frame is captured (the `sleep` helper already exists):
   `if (process.env.THROTTLE_MS) await sleep(Number(process.env.THROTTLE_MS));`
   then run with `set THROTTLE_MS=40` for a gentler render. In the same file add `"-threads", "2"` to the ffmpeg encode arguments.
5. Voice: prefer the Colab tier (GPU runs in the cloud). With local Kokoro or Whisper, run them one at a time.
6. Check Task Manager before and during a render. If CPU stays above about 60 percent, pause and raise `THROTTLE_MS`.
7. Work slowly. Correct beats fast. Stop and ask if something is unclear instead of guessing.
