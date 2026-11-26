# The Measured 3D-Toon Short Rulebook (v3)

Distilled from **38,231 frames analyzed at native 30 fps** across 22 viral shorts totaling **200M+ views**, calibrated against our gold benchmark `shorts/wren-pillars-short/` and enforced programmatically via `engine/check/gates.ts`.

---

## 1. Global Format, Audio & System Specs

| Parameter | Measured Range | Production Target | Automated Enforcement |
|---|---|---|---|
| **Aspect & Frame Rate** | `9:16` vertical, `30.00 fps` exact | `1080×1920` @ `30 fps` | `short_qa.py` |
| **Duration** | `38.0 s – 48.0 s` | `38.0 s – 45.0 s` | `voice_align.py` & `short_qa.py` |
| **First Spoken Word** | **`0.00 s`** (`0.08 s` max) | Frame `0–2` (`≤ 0.06 s`) — **zero silent lead-in** | `voice_align.py` & `short_qa.py` |
| **Tail After Last Word** | `0.25 s – 0.50 s` | Cut picture `0.35 s` after punchword | `voice_align.py` |
| **Narration Speed** | `3.65 – 3.90 words/sec` | `3.70 words/sec` (~140 words per 38s) | `voice_align.py` (`wps` metric) |
| **Dead Air (`gaps > 300 ms`)** | `< 0.40 s` total in entire video | Inter-sentence gap `0.10 – 0.16 s` | `short_qa.py` (`silencedetect`) |
| **Integrated Loudness** | **`-14.0 LUFS`** | **`-14.0 LUFS`** (`±0.5 LU`) | `short_qa.py` (`ebur128`) |
| **True Peak** | `≤ -1.2 dBFS` | **`≤ -1.2 dBTP`** | `short_qa.py` |
| **Voice-to-Stereo Margin** | `>= 20 dB` | `>= 20 dB` for `>= 65%` of video | `build_soundtrack.py` |
| **CPU / Process Throttle** | Never peg CPU to 100% | Spawn FFmpeg with `-threads 2` | `capture.mjs`, `short_qa.py` |

---

## 2. Mathematical Logic & Physics Rules (`check_logic.ts`)

Every short frame is mathematically sampled and tested across all active actors and props:

1. **Zero Solid Collisions:**
   - No character's torso/feet may intersect any `SolidBox` with `blocksCharacters !== false`.
   - Collision formula:
     $$\text{Collision} \iff p_x \in [min_x - r, max_x + r] \land p_y \in [min_y, max_y] \land p_z \in [min_z - r, max_z + r]$$
     where $r = 0.25\text{ m}$.
   - **Allowed tolerance:** `0` collisions.

2. **Absolute Grounding:**
   - Every grounded character must maintain:
     $$|y_{\text{actor}} - floorY| \le 0.035\text{ m}$$
   - Any character with $|y - floorY| > 0.035\text{ m}$ must be explicitly flagged with `{ airborne: true }` (e.g. jumping, falling, or climbing).

3. **Continuous Liveliness (Zero Static Dead Holds):**
   - Any sequence of $\ge 45\text{ frames}$ ($1.5\text{ s}$) where the camera delta is $< 0.005\text{ m}$ AND all character pose deltas are $< 0.005\text{ rad}$ is a **FATAL ERROR**.
   - Enforced by default via `cameraDrift()` in `engine/camera/` and `liveRigTransform()` (continuous breathing, posture sway, and saccades) in `engine/core/staging.ts`.

4. **Script & Timeline Integrity:**
   - Every spoken line in `script.json` must map to a valid beat in `timeline.ts` with a non-empty emotion tag and an existing speaker actor in `stage.ts`.

---

## 3. Mathematical Framing & Cinematography Rules (`check_framing.ts`)

Active characters' 3D landmarks (`headTop`, `faceCenter`, `feetBottom`, `leftShoulder`, `rightShoulder`) are projected through Three.js `PerspectiveCamera` into Normalized Device Coordinates ($[-1, +1]$):

1. **Headroom Boundary:**
   - Head top must never be cropped by the upper edge of the screen:
     $$headTop.ndcY \le +0.90$$
   - In extreme close-ups, if a haircut crop is intended, the shot definition must explicitly declare `{ allowHeadCrop: true }`.

2. **Edge Clipping Boundary:**
   - Characters must remain safely within horizontal frame margins:
     $$-0.94 \le leftShoulder.ndcX \land rightShoulder.ndcX \le +0.94$$
   - Entering or exiting characters must be declared with `{ allowEdgeEntry: true }`.

3. **Subtitle Caption Safe Zone:**
   - The subtitle captions occupy the lower region ($ndcY \in [-0.75, -0.40]$).
   - The active speaking character's face center must never be buried behind subtitles:
     $$activeSpeaker.faceCenter.ndcY \ge -0.35$$

4. **Zero Face Occlusion by Props:**
   - A direct 3D ray from `camera.position` to `actor.faceCenter` must **never** intersect a foreground `SolidBox` (e.g. scales, counters, lanterns, pillars).

5. **Camera Inside Solids:**
   - The camera position must never be placed inside any `SolidBox` with `blocksCamera !== false`.

---

## 4. Script & Seamless Loop Engineering Formula

Every script consists of exactly 8 beats totaling 38–45 seconds:

- **Beat 1 (0.00s – 4.50s) — Instant Paradox Hook:**
  - First 6 words state a concrete, bizarre fact or contradiction as plain reality.
  - Never use fluff phrases (*"Did you know," "In history," "Have you ever wondered"*).
  - Concrete stakes: numbers, money, survival, physical law.
- **Beat 2 (4.50s – 9.00s) — Setting & Authority Conflict:**
  - Introduce the adversary/boss/skeptic with an immediate sharp reaction.
- **Beat 3 (9.00s – 14.50s) — Escalation & Visual Gag:**
  - Authority confronts protagonist; trigger visual gag (e.g. purple rage `purpleLevel: 0 -> 1` with steam puffs `#7c3aed`).
- **Beat 4 (14.50s – 20.00s) — Climax & Breaking Point:**
  - Physical snap, threat, or apparent disaster strikes.
- **Beat 5 (20.00s – 26.50s) — `"You see,"` Mechanism Pivot:**
  - Exactly 68% of viral shorts use the exact phrase `"You see,"`.
  - Shift lighting immediately to **Night-Blue Blueprint Cutaway Mode**.
  - Explain the underlying physics or legal loophole with a simple everyday analogy.
- **Beat 6 (26.50s – 32.00s) — Analogy Demonstration:**
  - Show the physical analogy in action. Warm low-passed atmospheric synth pad plays quietly under narration.
- **Beat 7 (32.00s – 36.50s) — Return & Ironic Triumph:**
  - Snap back to **Golden Hour Sunset Mode**. Protagonist is vindicated; authority is humbled.
- **Beat 8 (36.50s – 40.00s) — Open Loop Connector:**
  - Final sentence ends on an open grammatical preposition or conjunction (*"...wondering why"*, *"...just because"*, *"...all so"*).
  - Camera glides smoothly back into `LOOP_CAM_POS` and `LOOP_CAM_LOOK` (Frame 0).
  - Line 8 seamlessly completes Line 1 grammatically and acoustically.

---

## 5. Visual Aesthetics & Proportions (`04_SHAPE_GUIDE.md`)

- **Bean Heads:** Superellipse $H/W = 0.94$, pure white `#fbf9f6`, plum outline `#241726` with $3:1$ thickness ratio.
- **Body Proportions:** $3.5\text{ HH}$ total height ($1.0\text{ HH}$ head, $1.1\text{ HH}$ bean torso, $1.4\text{ HH}$ legs).
- **Eyes:** Sharp pupils + V-brows + rectangular gridded teeth (never goofy white circle googly eyes!).
- **Props:** Sculpted `twoTone()` architectural geometry, CC0 `.glb` assets, ground-snapped with drop contact shadow.
- **Lighting:** Three-Act progression (`Day` $\rightarrow$ `Night-Blue` $\rightarrow$ `Golden Sunset`).

---

## 6. Grounded Anchor & Depth Plane Laws (Zero Floating Props / Sunk Feet)

1. **The 600×1000 Character Rig Law:**
   - Character textures must be drawn on a $600 \times 1000$ canvas with the bottom of the soles at $y = 975$.
   - The Three.js mesh plane geometry must be translated by `g.translate(0, (975 - 500) * SU, 0)` so the soles sit at exact local $y = 0.0$.
   - Grounded characters sit at world $y = 0.0$. Never use smaller canvas sizes (e.g. $480 \times 760$) that truncate ankles/shoes.
   - Contact shadows must be transparent radial dark ovals (`rgba(20, 16, 28, 0.45)` to transparent), never opaque white multiply planes.

2. **Environment Depth Plane Separation:**
   - **Hero/Actor Ground Plane:** $Z \in [0.0, 0.5]$, $y = 0.0$.
   - **Foreground Arch / Camera Aperture:** $Z \in [1.5, 2.5]$, out-of-focus or framing hero subject.
   - **Midground Props & Foliage:** $Z \in [-0.5, -2.5]$, base anchored at $y = 0.0$ (never floating).
   - **Background Ridges & Mountains:** $Z \le -5.0$. Geometric base must extend downward to $y \le -3.0$ with protective skirts so downward camera tilts or wide panning never expose empty space underneath terrain.

---

## 7. Context & Token Optimization (Headroom Integration)

When running agentic code generation, project linting, or review workflows:
- Run OpenCode or sub-agents wrapped with Headroom:
  ```powershell
  headroom wrap opencode -- "task description"
  ```
- Local proxy at `http://127.0.0.1:8787` transparently compresses large file reads, logs, and tool outputs by 20–57% using AST pruning and CCR (Compress-Cache-Retrieve via `headroom_retrieve` MCP tool).

