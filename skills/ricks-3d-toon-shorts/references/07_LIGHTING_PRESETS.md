# 07 — 3-Act Lighting Presets & Shader Calibration

This guide details the three distinct lighting modes extracted from `shorts/wren-pillars-short/` (`engine/look/lights.ts`, `sky_rig.ts`, `shade.ts`, and `cardshade.ts`) that define the signature visual aesthetic of our shorts.

---

## 1. Act 1: Sunny Day Mode (Beats 1–4: Setup, Conflict, Escalation)

A crisp, warm English morning with clean contrast, saturated warm-cool shadows, and architectural definition.

```
       Sun (az 75°, el 48°)
             \
              \  Key: [1.58, 1.50, 1.33]
               v
        [Character / Architecture]
              /
      Shadow: Violet-Warm Blend (Y ratio ~0.50)
```

- **Sun Angles:** Azimuth $75^\circ$, Elevation $48^\circ$.
- **Key Light Color & Intensity:** `[1.58, 1.50, 1.33]` (warm cream-white).
- **Ambient Light:** Soft skylight bounce `[0.45, 0.48, 0.55]`.
- **Sky Dome:**
  - Horizon: `#b8d0ec` (pale warm cyan).
  - Zenith: `#3e7fd2` (saturated royal blue).
  - Sun Disc: Size $0.04$, additive intensity $2.5$.
- **Fog:** Linear horizon-matched fog from $25\text{ m}$ to $300\text{ m}$.
- **Shadow Balance:** Shadow luminance never drops into muddy black or grey ($Y_{\text{shade}} / Y_{\text{lit}} \approx 0.50$).

---

## 2. Act 2: Deep Night-Blue / Blueprint Cutaway Mode (Beats 5–6: "You see," Pivot & Physics Analogy)

Triggered immediately on the word *"You see,"*. Dims the physical world into a dramatic nighttime drafting table where glowing cyan and gold diagram lines explain the mechanism.

```
      Blueprint Rim Light (az 35°, el 52°)
             \
              v
        [Analogy Subject / Prop]
              /
      Deep Indigo Ground & Violet Shadows
```

- **Sun/Moon Angles:** Azimuth $35^\circ$, Elevation $52^\circ$.
- **Key Light Color & Intensity:** `[0.65, 0.72, 1.10]` (cool moonlight rim).
- **Ambient Light:** `[0.18, 0.20, 0.35]` (deep indigo).
- **Sky Dome:**
  - Horizon: `#1e2b58` (deep midnight indigo).
  - Zenith: `#0d1330` (near-black space navy).
- **Glowing Diagram Highlights:**
  - Emissive accent colors: `#38bdf8` (cyan) and `#facc15` (gold).
  - HDR value $> 1.5$ triggering the postprocessing `BloomEffect` with a $\sim 25\text{ px}$ luminous halo.

---

## 3. Act 3: Golden Hour Sunset Mode (Beats 7–8: Vindicated Triumph & Seamless Loop)

A triumphant, glowing sunset with long dramatic silhouettes, violet cast shadows, and warm lens flare that glides back into Frame 0.

```
   Low Backlit Sun (az 8°, el 8°)
        \
         v  Warm Key: #ffb36b
       [Hero / Architecture] -------> Long Silhouettes Toward Lens
       Cast Shadows: Stylized Mauve-Violet (#565072)
```

- **Sun Angles:** Azimuth $8^\circ$, Elevation $8^\circ$ (nearly horizontal back-rim).
- **Key Light Color & Intensity:** `[1.85, 1.35, 0.90]` (rich peach-gold).
- **Ambient Light:** Mauve fill `[0.55, 0.42, 0.60]`.
- **Sky Dome:**
  - Horizon: `#ffd08a` (warm glowing peach).
  - Zenith: `#6a4f8c` (rich dusky mauve).
  - Sun Disc: Size $0.09$, additive intensity $4.0$.
- **Cast Shadows:**
  - Highly stylized blue-violet ratio: lit ground `#dc9244` $\rightarrow$ cast shadow `#565072` ($B_{\text{shade}} / B_{\text{lit}} \approx 2.5 - 3.0$).

---

## 4. Card Shading & Contact Shadow Standards (`cardshade.ts`)

- **Card Luminance Floor:** 2D character cards receive scene light tinting, but are clamped so they never dim below $0.86$ in shadow.
- **Head Value ($V \ge 0.88$):** White bean heads remain unmistakably bright and readable against all backgrounds.
- **Soft Shading Curves:**
  - Head: $\sim 14\%$ soft spherical crescent.
  - Torso: $\sim 22\%$ top-to-bottom directional gradient.
- **Feet Contact Shadow:** Under character feet, a soft multiply ground contact blob ($Y \approx 0.58$, radius $0.35\text{ m}$) anchors characters to the ground plane, eliminating floating.

---

## 5. Depth of Field Calibration (`lensblur.ts`)

- **Active Screen Time:** $\sim 35\%$ of video.
- **Close-Ups (CU):** $c_{\text{Inf}} = 14 - 16\text{ px}$ (soft creamy architectural bokeh).
- **Medium Shots (MS):** $c_{\text{Inf}} = 10 - 12\text{ px}$.
- **Establishing Wides:** $c_{\text{Inf}} = 0\text{ px}$ (pin-sharp from foreground to horizon).
