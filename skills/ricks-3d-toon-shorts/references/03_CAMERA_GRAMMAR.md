# 03 — Camera Grammar & Cinematography Rules

In vertical 9:16 storytelling, amateur animations look robotic when the camera is static, poorly framed, or disregards cinematic axis rules. This grammar codifies the cinematography patterns measured across 38,231 frames.

---

## 1. Shot Taxonomy & Spatial Rules

| Shot Type | Purpose | Camera Distance & Height | Typical FOV | Character Framing in 9:16 |
|---|---|---|---|---|
| **3/4 Elevated Hero (LOOP)** | Frame 0 & Frame TOTAL anchor; establishes architecture and characters | `dist = 5.0 - 8.0m`, `y = 2.2 - 3.2m` | `38° - 42°` | Full body + architectural context; head at `y_ndc ≈ +0.40` |
| **Establishing Wide (EWS)** | Beat 2 setting & scale | `dist = 7.0 - 12.0m`, `y = 2.5 - 4.0m` | `42° - 48°` | Environment dominates; multiple characters visible |
| **Medium Two-Shot (M2S)** | Dialogue, confrontation, boss vs hero | `dist = 3.2 - 4.5m`, `y = 1.4 - 1.8m` | `36° - 40°` | Waist up (`3.5 HH` characters); both faces clear of edges |
| **Close-Up (CU)** | Emotion, rage gag, shock reaction | `dist = 1.8 - 2.5m`, `y = 1.4 - 1.6m` | `30° - 35°` | Chest up; head fills upper third (`headTop` at `+0.75 to +0.85`) |
| **Low-Angle Insert (LAI)** | Heavy stomping boots, cracking timber, rolling wheels | `dist = 1.2 - 2.2m`, `y = 0.2 - 0.6m` | `45° - 55°` | Ground level; dramatic upward angle |
| **Diagram Cutaway (DC)** | Beat 5/6 `"You see,"` physical analogy | `dist = 3.5 - 6.0m`, `y = 1.8 - 2.8m` | `35° - 40°` | Clean isolation on the analogy prop against night sky |

---

## 2. The 180° Rule (Axis of Action)

- In any dialogue or confrontation between Character A and Character B:
  - Establish an imaginary vector line connecting Character A and Character B.
  - All cameras for that dialogue must remain on **ONE side of the axis**.
  - Character A must consistently look Screen-Right ($x_{\text{look}} > 0$).
  - Character B must consistently look Screen-Left ($x_{\text{look}} < 0$).
- Crossing the axis flips their screen direction and causes severe viewer disorientation. To cross the axis intentionally, use a **continuous tracking shot** that orbits across the line or cut to a neutral on-axis insert.

---

## 3. Motivated Camera Motion: Zero Dead Static Holds

- **The Rule:** In 78.6% of viral short frames, the camera is actively moving.
- **Never hold a camera dead-still for $\ge 45\text{ frames}$ ($1.5\text{ s}$).**
- **Continuous Subtle Drift:** Even during dialogue, apply subtle exponential inward dolly creep ($0.15\% - 0.35\%$ per frame) via `cameraDrift()` in `engine/camera/camera.ts`:
  $$pos(t) = pos_0 + (look - pos_0) \cdot (1 - e^{-k \cdot t})$$
- **Punch Dollies:** On punch words and climax snaps, accelerate dolly push-in to $0.60\%$ per frame over 20–30 frames.
- **Impact Kick (`kickAt`):** On physical impacts (hammer strike, bolt snap, boot stomp), add a decaying sign-flipped shake:
  $$kick = g \cdot (-1)^n \cdot (1 - n/7)^{1.5}, \quad \text{roll} = \pm 0.25^\circ$$

---

## 4. Mathematical Framing Constraints (NDC Space)

All active characters are projected into Normalized Device Coordinates ($[-1, +1]$) and checked frame-by-frame:

```
+1.00 ------------------------------------------- Screen Top
+0.90 --------- HEADROOM LIMIT (headTop <= 0.90) -----------
      |                                       |
      |             FACE ZONE                 |
      |       (faceCenter: +0.20 to +0.60)    |
      |                                       |
-0.35 --------- CAPTION CLEARANCE LIMIT --------------------
      |                                       |
      |       SUBTITLE CAPTION ZONE           |
      |       (ndcY: -0.75 to -0.40)          |
      |                                       |
-1.00 ------------------------------------------- Screen Bottom
     -0.94                                  +0.94
   LEFT EDGE                              RIGHT EDGE
```

1. **Headroom ($headTop.ndcY \le +0.90$):**
   - Head top (including shako hats, periwigs, and helmets) must have at least 10% screen height margin at the top of the frame.
2. **Edge Safety ($-0.94 \le ndcX \le +0.94$):**
   - Characters must not have shoulders or elbows sliced by the vertical phone screen borders.
3. **Caption Zone ($activeSpeaker.faceCenter.ndcY \ge -0.35$):**
   - Never stage speaking characters in the lower third of the screen where dynamic kinetic subtitles are rendered!
4. **Prop Occlusion:**
   - No foreground solid box (scale, counter, lantern post) may occlude the direct line-of-sight ray from camera to face.

---

## 5. Transition Grammar

- **Continuous Camera Travel:** Prefer tracking glides where camera pans or cranes between characters over jump cuts.
- **Hook Flash (Beat 1 to Beat 2):** Use a 4-frame white exposure flash `[1.0, 0.75, 0.45, 0.20]` on the paradox punchline.
- **Lighting Crossfade (Beat 4 to Beat 5):** When shifting into Night-Blue on *"You see,"*, use a 6–8 frame smootherstep transition.
- **Seamless Loop Glide (Beat 8 to Beat 1):** Over the final 18 frames, glide camera coordinates and look target back into `LOOP_CAM_POS` and `LOOP_CAM_LOOK`.
