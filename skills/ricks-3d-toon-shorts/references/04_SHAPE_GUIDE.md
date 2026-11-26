# 04 — Shape Guide & Measurable Proportions

This guide provides exact, mathematical numeric targets for 2D/2.5D character puppets, props, ink strokes, and color palettes. Never guess proportions or eyeball scaling.

---

## 1. Character Proportions & Scale (Adult Standard)

```
        Crown
        ( / \ )         <- Head Height = 1.0 HH (0.42m)
       |  • •  |           Superellipse Bean: H/W = 0.94
        \  =  /
       ---===---        <- Neck/Collar
      /         \
     |   TORSO   |      <- Torso Height = 1.1 HH (0.46m)
     |   BEAN    |         Torso Width  = 0.80 W (0.34m)
      \         /
       |       |
       |  LEG  |        <- Leg Height   = 1.4 HH (0.59m)
       |       |           Leg Stroke   = 0.058 W (0.024m)
      ===     ===       <- Foot Stroke  = 0.16 W (0.067m)
```

| Metric | Target Value | Allowed Tolerance | Notes |
|---|---|---|---|
| **Total Height** | **`3.50 HH`** (`1.72 m`) | `3.45 - 3.55 HH` | Tall soldiers/officers up to `2.15 m` with shako hats |
| **Head Ratio** | `1.00 HH` (`0.42 m`) | `0.40 - 0.44 m` | Bean superellipse ($H/W = 0.94$) |
| **Torso Ratio** | `1.10 HH` (`0.46 m`) | `0.44 - 0.48 m` | Bean torso |
| **Legs Ratio** | `1.40 HH` (`0.59 m`) | `0.56 - 0.62 m` | Single curved stroke (never chunky 3D cylinders) |
| **Arm Stroke** | `0.052 W` (`0.022 m`) | `0.020 - 0.025 m` | Single stroke hanging outside torso |
| **Hand Dot** | `0.055 W` (`0.023 m`) | `0.021 - 0.025 m` | Filled ink circle |
| **Stout Boss/Mayor** | `3.47 HH` (`1.65 m`) | `torsoWidth = 0.92 W` | Barrel torso |
| **Child Ratio** | `2.85 HH` (`1.20 m`) | `2.80 - 2.90 HH` | Oversized head ($1.00\text{ HH}$ vs $0.85\text{ HH}$ body) |

---

## 2. Superellipse Bean-Head Geometry

The head is neither a circle nor a stretched oval. It is a mathematical superellipse with asymmetrical egg curvature:
$$\left|\frac{x}{a}\right|^{n(y)} + \left|\frac{y}{b}\right|^{n(y)} = 1$$
- **Aspect Ratio:** $b / a = 0.94 \pm 0.04$ (slightly wider than tall).
- **Crown Exponent:** $n_{\text{top}} = 1.75$ (softly pointed crown).
- **Jaw Exponent:** $n_{\text{bot}} = 2.30$ (fuller, squared jaw).
- **Chin Taper:** $egg = -0.12$.
- **Facing-side Bulge:** $asym = +0.08$ on the cheek facing the camera look direction.
- **Harmonic wobble:** $0.8\%$ organic hand-drawn variation around perimeter.

---

## 3. Color Palettes & Contrast Ratios

| Component | Hex Code | Purpose & Rule |
|---|---|---|
| **Head Fill (Default)** | `#fbf9f6` | Warm off-white (never pure `#ffffff` which clips in bloom) |
| **Purple Rage Gag** | `#7c3aed` | Triggered via `purpleLevel: 0 -> 1` on extreme fury/humiliation |
| **Character Ink Outline** | `#241726` | Deep plum-black. Ratio $3:1$ thick-thin modulation based on sun angle |
| **World 3D Outline** | `#050507` | Near-black Three.js `InkPass` (inverted view normal + depth edge) |
| **Day Sky Horizon** | `#b8d0ec` | Warm pale blue, gradient to `#3e7fd2` zenith |
| **Night Sky Horizon** | `#1e2b58` | Deep indigo, gradient to `#0d1330` zenith |
| **Blueprint Accent** | `#38bdf8` | Bright glowing cyan lines (`HDR > 1.5` bloom) in explanation cuts |
| **Golden Sunset Sky** | `#ffd08a` | Peach horizon gradient to `#6a4f8c` mauve zenith |

---

## 4. Ink Stroke Widths & Normalization

- **Character Card Outline:**
  - Base stroke width $w_0 = 5\% W$ ($\approx 2.4\text{ px}$ at 1080p).
  - Modulated by contour normal angle:
    $$w(\theta) = w_0 \cdot \left(1 + 0.45 \cdot \cos(\theta - \theta_{\text{thick}})\right)$$
  - Thickest on the grounded shadow side ($64^\circ$ toward bottom-right).
- **World 3D Mesh Inking (`InkPass`):**
  - $5.1\text{ px}$ at $6\text{ m}$ camera distance.
  - Scales gracefully with perspective depth ($3.3\text{ px}$ at $90\text{ m}$).
  - Injected before `LensBlur` so background architecture outlines blur naturally.

---

## 5. Prop Scaling Rules

All articulated props in `charparts.ts` and 3D kits in `props3d.ts` must maintain realistic relative scales:
- **Musket:** Length $1.42\text{ m}$ (slung on shoulder or grounded at hip).
- **Rolled Blueprint:** Length $0.55\text{ m}$, diameter $0.08\text{ m}$.
- **Blacksmith Hammer / Mallet:** Head $0.18\text{ m}$, handle $0.48\text{ m}$.
- **Brass Scales of Justice:** Height $0.65\text{ m}$, width $0.52\text{ m}$.
- **Street Lantern:** Post height $3.20\text{ m}$, lantern head $0.45\text{ m}$.
- **Market Table / Counter:** Surface height $0.85\text{ m}$, width $1.60\text{ m}$, depth $0.75\text{ m}$.
