# The Measured 3D-Toon Short Rulebook

Distilled from **38,231 frames analyzed at native 30 fps** (`21.24 minutes` across 22 viral shorts totaling **200M+ views**), word-level millisecond transcripts, EBU R128 loudness metering, and 7-domain WebGL shader calibration.

---

## 1. Global Format & Audio Mastering Specs

| Parameter | Measured Median (Range across 22 Shorts) | Production Target |
|---|---|---|
| **Aspect & Frame Rate** | `9:16` vertical, `30.00 fps` exact | `1080×1920` (or `1440×2560` 2K), `30 fps` |
| **Duration** | `62.7 s` (`30.9 s – 77.8 s`; tight explainers `31–45 s`) | `30–35 s` (tight mode) or `55–65 s` (story mode) |
| **First Spoken Word** | **`0.00 s`** in 21/22 shorts (`0.08 s` max) | Frame `0–3` (`≤ 0.10 s`) — **zero silent lead-in** |
| **Tail After Last Word** | **`0.35 s`** (`0.05 s – 0.85 s`) | Cut picture `0.25–0.50 s` after the twist word lands |
| **Narration Speed** | **`3.71 words/sec`** (`3.31 – 4.14 w/s`) | `3.65 – 3.90 w/s` (`~112–120 words` per `30 s`) |
| **Dead Air (`gaps > 250 ms`)** | **`0.44 s` total** across an entire 60s video (`0.0 – 2.37 s`) | Sentence gaps `0.12 – 0.22 s`; almost zero dead air |
| **Integrated Loudness** | **`-14.0 LUFS`** (17/22 hit `-14.0` to `-14.1`; 5 hit `-15.0`) | **`-14.0 LUFS`** integrated (`±0.2 LU`) |
| **Loudness Range (`LRA`)** | **`2.2 LU`** (`1.6 – 3.2 LU`) | `1.8 – 2.8 LU` (steady narrator + ducked bed) |
| **True Peak** | **`-1.9 dBFS`** (`-1.1 – -3.3 dBFS`) | `≤ -1.2 dBTP` via 4x-oversampled lookahead limiter |
| **Music & SFX Balance** | Bed sits `6–10 LU` under active speech | Music `-10 LU` vs voice (with `-3 dB` word-keyed duck); SFX events `-6 dB` |

---

## 2. Layer 1 — Script Engineering Formula (22/22 Follow This Arc)

1. **Sentence 1 = Paradox Stated as Plain Fact (`10–16 words`):**
   - Never start with *"Did you know..."*, *"In 1689..."*, or *"Have you ever wondered..."*.
   - Start with a concrete action that sounds **reckless, backwards, or impossible**:
     - *"He sawed gaps into a railroad every 39 feet."*
     - *"He poured cooking oil into the sea with a pirate ship right behind them."*
     - *"He built four stone pillars to hold up a town hall, and left a two-inch gap at the top."*
2. **Concrete Stakes & Named Roles (`1–2 sentences`):**
   - Present tense (*"It's 1689, and the mayor walks in..."*), specific numbers (`82 holes`, `39 feet`, `15 minutes`, `two inches`).
3. **Mockery & Escalation (`2–4 beats`):**
   - Authority figures or bystanders mock the protagonist in **short, quotable 1-line dialogue** (*"Are we fighting them or grating cheese?"*, *"You're wrecking my railroad!"*).
   - Each beat raises physical stakes and gives the animator a **literal visual gag** (e.g., a boss's white face flushing deep purple `#7c3aed` with steam puffs, or measuring a gap with a coin vs. paper).
4. **The `"You see,"` Mechanism Pivot (`68%` / `15 of 22` use the exact phrase `"You see,"`):**
   - Right at the climax/question, pivot with **`"You see,"`** into the underlying physical, geometric, or legal mechanism.
   - Pair the physics with a **zero-jargon everyday analogy** (*kid on a swing*, *blowing on hot soup*, *catching a falling phone*, *stones in an arch*).
   - **Visual Cue:** Shift the 3D scene lighting dramatically on `"You see,"` into **Deep Night-Blue / Blueprint Cutaway Mode** so the viewer *feels* the explanation chapter before snapping back to warm daylight/sunset for the payoff.
5. **Ironic Callback Payoff (`Final 1–2 sentences`):**
   - Show the skeptic's "safe" version failing or the protagonist's "dumb" trick working effortlessly. End on the punchword.

---

## 3. Layer 2 — Camera & Motion Grammar (Why Amateur Clones Look "Robotic")

Measured via 4-quadrant sub-pixel 2D FFT phase correlation across **38,231 frames**:

| Motion Metric | Measured Value | Implementation Rule |
|---|---|---|
| **Moving Frames Share** | **`78.6%`** (`24.6%` slow creep + `54.8%` active glide; only `21.4%` still) | **Never hold a dead-still camera `≥ 4 frames`.** Every hold creeps inward. |
| **Push-In Bias** | **`58.0%`** push-in vs pull-out (`up to 76%` in explainers) | Default hold motion = exponential dolly push-in `0.15% – 0.35% / frame`, boosted to `0.60% / frame` over `~30 frames` on punch words. |
| **Active Glide Curve** | **Symmetric Smootherstep** (`u³(6u² − 15u + 10)`), `18–40 frames` (`~23 f` median) | Peak speed `= 1.875 × distance / dur`. Keep peak `14–26 px/frame` at 720p (`21–39 px/f` at 1080p). **Never** use 3-frame quartic snaps! |
| **Hard Cuts** | **`0.0` median** (`15 of 22` shorts have **zero** hard cuts!) | Prefer continuous camera travel (pan/crane/follow-object), a **4-frame white flash** `[1.0, 0.75, 0.45, 0.20]` after the hook, or a **6–8 frame crossfade** when jumping time/place. Reserve hard cuts strictly for reframes `> 50%` frame width where a whip/crossfade doesn't fit. |
| **Handheld Sine Float** | **`0.08 px` residual (NONE)** | **Zero** handheld Perlin/sine wobble. Calm holds only push in smoothly. |
| **Impact Shake (`kickAt`)** | **Sign-flipping 15 Hz impulse**, `~4.5 px` @1080p, decays to `0` in **`7 frames`** | `g * (n % 2 ? -1 : 1) * (1 - n / 7)^1.5`, roll `±0.23°`. Stop push-in at impact. |
| **Camera Height & Roll** | Eye-level `0.79 × char height` (`~1.5–1.7 m`) in `82%` of shots; Dutch roll `3.5–5°` on emphasis | Keep `< 15%` of shots below `1.0 m` (reserve low angles for boot/floor inserts). |

---

## 4. Layer 3 — 2D Character Construction & Micro-Animation

1. **Pure-White Bean Heads (`#fbf9f6` – `#ffffff`):**
   - **Not** tall ellipses (`H/W = 1.17` looks weird) and **not** perfect geometric circles: use a **superellipse bean** (`H/W = 0.94 ± 0.04`, pointed crown `nTop = 1.75`, fuller jaw `nBot = 2.30`, chin taper `egg = -0.12`, facing-side cheek bulge `asym = +0.08`, per-character tilt `±4°`, `0.8%` harmonic contour wobble).
   - Special literal gag override: flush head fill to `#7c3aed` (purple rage) or `#fca5a5` ONLY when explicitly motivated by the script!
2. **Proportions (`3.5 Head-Heights`):**
   - Adults = **`3.5 HH`** (`1.0 HH` head + `1.1 HH` bean torso + `1.4 HH` legs; torso width `0.80 W`). Stout bosses/mayors = `3.47 HH` (`0.92 W` torso). Kids = `2.85 HH`.
   - Legs = single curved ink strokes **`0.058 W`** thick (never chunky tubes!). Arms = **`0.052 W`** strokes hanging **outside** the torso bean with **`0.055 W` filled ink-dot hands** and **`0.16 W` outward foot strokes**.
3. **Thick-Thin Dark Plum Ink (`#241726`):**
   - Never pure `#000000` on characters, and never uniform stroke width.
   - Base outline `w0 = 5% W`, modulated around contour angle `θ` by `w(θ) = w0 · (1 + 0.45 · cos(θ − θ_thick))` (`~3:1` max-to-min ratio), weighted opposite the scene sun and pulled toward the ground (`~64°`).
4. **Deadpan Face Library (Zero Blush, Zero Eye Catchlights):**
   - Eye spacing = **`0.26 W`** center-to-center (tight!). Features shift **`+0.07 W`** toward the facing direction.
   - Default eye = **lidded half-disc** (horizontal lid stroke `0.18 W` + dark lower half-disc `0.14 × 0.12 W`) for the signature deadpan look.
   - `shock` eyes = large white sclera circles (`0.22 W` diameter, almost touching, tiny `0.06 W` pupils).
   - Brows = tapered strokes (`0.05 W` inner $\rightarrow$ `0.025 W` outer) sitting high at `y = -0.20 W`.
5. **Life & Timing Rules:**
   - **Animated on ones (`30 fps`)** during walks/actions; **pixel-frozen** when standing idle (extras never wave or hop unless cued!).
   - **Blinks:** Every **`0.5 – 2.3 s`**, shaped over **4 frames (`0.5 -> 1.0 -> 1.0 -> 0.5`)**, PLUS an automatic blink masking every expression swap!
   - **Reaction Lead:** Expression and pose swaps trigger **`2 frames` (`0.067 s`) BEFORE** the spoken word onset.
   - **Planted Walks:** Step duration `10–12 frames` (`~2.5–2.8 steps/s`), `5%` body bob (lowest at foot contact), `1° -> 7°` forward lean cycle, stance foot locked to ground speed (zero ice-skating).
   - **Strike / Action Timing:** `4 f` wind-up $\rightarrow$ **`6–7 f` held anticipation at apex** $\rightarrow$ **`1-frame` snap impact** on the word onset + `5 f` 2D burst sprite.

---

## 5. Layer 4 — 3D World, Lighting, Ink, DOF & Grade Targets

1. **Three-Act Story Lighting (`lights.ts` + `shade.ts`):**
   - **Sunny Day (Setup & Escalation):** Camera-relative side-back sun (`az 75°, el 48°`), warm key `[1.58, 1.50, 1.33]`, saturated warm-cool two-tone shadow (`Y ratio ~0.50`, never muddy grey/black!), sky `#b8d0ec` horizon $\rightarrow$ `#3e7fd2` at `20°+`, linear horizon-matched fog `25 -> 300 m`.
   - **Deep Night-Blue (`"You see,"` Explanation Mode):** Cool indigo ambient + directional moon/blueprint rim (`az 35°, el 52°`), sky `#1e2b58` $\rightarrow$ `#0d1330`, violet shadows `#22204a`, glowing cyan/gold diagram highlights (`HDR > 1.5` so `BloomEffect` gives a `~25 px` halo!).
   - **Golden Hour Sunset (Payoff):** Low backlit sun (`az 8°, el 8°`), warm key toward `#ffb36b`, **stylised violet-blue cast shadows** (`B_shade / B_lit ≈ 2.5–3.0`, e.g. lit ground `#dc9244` $\rightarrow$ shadow `#565072`), peach horizon `#ffd08a` $\rightarrow$ mauve top `#6a4f8c`, sun disc + additive halo + long real character silhouettes toward the lens.
2. **Card Shading (`cardshade.ts`) & Contact Shadows:**
   - Zero flat emissive paste-on! Cards take scene light tint, never dim below `0.86` in cast shadow (`V ≥ 0.88` on white heads), carry a `~14%` soft crescent across the head and `~22%` gradient across the torso, plus a soft multiply ground contact blob (`Y ~0.58`) under the feet.
3. **World Ink Outlines (`ink.ts` — `InkPass`):**
   - Screen-space depth 2nd-difference (near-side only, `0` on flat planes) + view-normal crease angle (`> 35°`, `×0.8` width) + concave ground contact (`0.7`).
   - Near-black `#050507`, `5.1 px` at `6 m` $\rightarrow$ `3.3 px` at `90 m` (at `1080p`, scaled by `height / 1920`), blended in display gamma **BEFORE** `LensBlur` so background outlines blur with DOF.
   - Characters, 2D FX sprites, sky, and clouds **MUST** be on Layer `NOINK` (`3`).
4. **Thin-Lens Depth of Field (`lensblur.ts`) & Framing:**
   - Active on **`~35%` of screen time** (CU `cInf 14–16 px`, MS `10–12 px`, macro inserts `14–16 px`; establishing wides `cInf = 0`).
   - Place blurred foreground framing props at `0.35–0.50 × focus distance` covering `10–20%` of one corner in `~1/3` of MS/CU shots.
5. **Final Grade (`grade.ts`):**
   - Runs **after** `ToneMappingEffect(NEUTRAL)`: 7-knot monotone Hermite curve (`luma_p5 ≥ 0.14`, day `luma_p50 ~0.55`, `luma_p99 ~0.95`), 3-way split tint (warm/violet lifted darks, never `[0,0,0]`), corner/centre vignette `~0.75–0.85`, **zero film grain** (reference has none and grain bloats H.264 bitrate 4x).

---

## 6. Readability Traps Checklist (Verify Before Final Render)

- [ ] **No camera inside geometry:** Run ray/box sight-line culling (`inTheWay`) for every camera path sample across every shot.
- [ ] **No clipped mystery blobs at frame edges:** Any prop `< 2 m` from a lens must read as a recognisable silhouette or be culled.
- [ ] **Unlit painted signs/diagrams:** Signs, rulers, and diagram labels use unlit/emissive-safe materials so side-lighting never turns text/icons murky grey.
- [ ] **Rails/beams never slice across faces:** Adjust camera elevation (`~1.6–2.4 m`) so horizontal rails cross legs or pass above hats, never across eyes.
- [ ] **No double outlines:** Never paint black borders along 3D box UV edges in `paint.ts` (`InkPass` already inks 3D edges); paint internal plank/stone seams as soft dark tints (`local × 0.4`).
- [ ] **No static freezes:** `short_qa.py` must report **zero** unplanned frozen spans `≥ 12 frames`, **zero** black frames, and integrated loudness within `-14.0 ± 0.4 LUFS`.
