# 06 — Automated Gates & Quality Inspection Checklist

Every project must satisfy this comprehensive automated QA checklist before it can be delivered. No manual "looks good to me" approvals are permitted without passing the automated gates.

---

## 1. Automated Mathematical Gates Scorecard (`engine/check/gates.ts`)

The gatekeeper tests every active character landmark and camera ray at sampled frames (every 5 frames by default):

### Logic & Physics Assertions
- [ ] **Solid Collision Count = 0:**
  - Formula: $\text{Collision} \iff \text{pointInsideBox}(p_{\text{actor}}, \text{solid}) \text{ with } r = 0.25\text{ m}$.
  - No character torso or foot may penetrate any table, wall, counter, or pillar.
- [ ] **Grounding Failures (> 0.035m) = 0:**
  - Formula: $|y_{\text{actor}} - floorY| \le 0.035\text{ m}$.
  - Any airborne actor must have `{ airborne: true }` declared explicitly in `stage.ts`.
- [ ] **Dead Static Holds (>= 1.5s / 45 frames) = 0:**
  - Any span of $\ge 45\text{ frames}$ where camera delta $< 0.005\text{ m}$ AND character delta $< 0.005\text{ rad}$ is blocked.
- [ ] **Unmapped Script Lines = 0:**
  - Every line in `script.json` must map to a valid line in `timeline.ts` with an active speaker actor.

### 3D -> 2D NDC Camera Framing Assertions
- [ ] **Headroom Violations ($headTop.ndcY \le +0.90$) = 0:**
  - Characters' heads, hats, wigs, and shakos must never clip through the top edge of the screen.
- [ ] **Edge Clip Violations ($-0.94 \le ndcX \le +0.94$) = 0:**
  - Characters must not have shoulders or arms awkwardly sliced by the left or right phone border unless `{ allowEdgeEntry: true }`.
- [ ] **Caption Zone Clearance ($activeSpeaker.faceCenter.ndcY \ge -0.35$) = 0:**
  - The speaking character's face must sit strictly above the dynamic kinetic subtitle banner ($ndcY \in [-0.75, -0.40]$).
- [ ] **Prop Face Occlusions = 0:**
  - The line-of-sight ray from `camera.position` to `actor.faceCenter` must not intersect any foreground `SolidBox`.
- [ ] **Camera Inside Solid = 0:**
  - `camera.position` must never intersect any solid volume.
- [ ] **Framing Pass Rate = 100%:**
  - All sampled frames pass all mathematical criteria.

---

## 2. Visual "Eyes" Comparator Checklist (`sheet.py` & `sbs.py`)

- [ ] **Contact Sheet Inspection (`review/sheet.jpg`):**
  - Run `python engine/tools/sheet.py review/sheet.jpg 20 10`.
  - Verify every single shot has clear readability, distinct color staging, and active micro-acting.
- [ ] **Side-by-Side Benchmark Comparison (`review/sbs_*.jpg`):**
  - Run `python engine/tools/sbs.py <benchmark_still.jpg> <current_still.jpg> review/sbs_01.jpg`.
  - Verify luminance contrast ($\ge 0.40$), ink line clarity, and skin brightness ($V \ge 0.88$).

---

## 3. Audio & Post-Render QA Checklist (`short_qa.py`)

- [ ] **Resolution & Frame Rate:** Exactly `1080x1920` @ `30.00 fps`.
- [ ] **Integrated Loudness:** Exactly `-14.0 LUFS` ($\pm 0.5\text{ LU}$) via ITU-R BS.1770 / EBU R128.
- [ ] **True Peak:** $\le -1.2\text{ dBTP}$ (zero inter-sample clipping).
- [ ] **Dead Air Spans (> 0.8s):** `0` detected.
- [ ] **Voice-to-Stereo Bed Margin:** $\ge 20\text{ dB}$ for $\ge 65\%$ of the total duration.
- [ ] **Visual Glitches:**
  - Black frames: `0`.
  - Unplanned white flash: `0`.
  - Unplanned frame diff spikes (pops): `0`.
  - Frozen spans ($\ge 15\text{ frames}$): `0`.
- [ ] **Loop Seam Delta:**
  - Mean absolute pixel difference between Frame 0 and Frame $N-1$ is $\le 12.0$.
