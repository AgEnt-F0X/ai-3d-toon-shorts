# 02 — Story Formula & Seamless Loop Engineering

Every viral 3D toon short follows a strict, empirically verified 8-beat story formula derived from 22 shorts with over 200M views. The script must never hallucinate facts and must loop seamlessly from the last word back into the first.

---

## 1. Golden Metrics

- **Duration:** 38.0 s to 45.0 s (1,140 to 1,350 frames @ 30 fps).
- **Total Word Count:** 135 to 165 words.
- **Pacing:** $3.65 - 3.90\text{ words/sec}$ (median $3.71\text{ w/s}$).
- **First Word:** Lands at Frame 0–2 ($\le 0.06\text{ s}$) — zero dead air at the start.
- **Outro Tail:** Cut picture exactly $0.35\text{ s}$ after the final word.

---

## 2. The 8-Beat Structural Arc

| Beat | Name | Time Range | Words | Emotion | Lighting | Core Function & Visual Action |
|---|---|---|---|---|---|---|
| **1** | **Paradox Hook** | `0.00s - 4.50s` | 14–18 | `urgent_hook` | Day | State a concrete contradiction or bizarre physical act as undeniable fact. First 6 words hook instantly. |
| **2** | **Setting & Stakes** | `4.50s - 9.00s` | 15–20 | `rising_tension` | Day | Ground in time/place with named roles and specific numbers (money, height, count, laws). |
| **3** | **Escalation & Gag** | `9.00s - 14.50s` | 18–22 | `character_shout` | Day | Skeptic / boss confronts protagonist. Trigger visual gag (e.g. purple rage `purpleLevel: 0 -> 1` with temple steam). |
| **4** | **Crisis / Snap** | `14.50s - 20.00s` | 18–22 | `ultimatum_sly` | Day | The system breaks or crisis reaches peak tension. |
| **5** | **"You see," Pivot** | `20.00s - 26.50s` | 20–25 | `intimate_reveal` | Night-Blue | Pivot with *"You see,"*. Lighting snaps to blueprint/cutaway. State underlying physical or legal loophole. |
| **6** | **Everyday Analogy** | `26.50s - 32.00s` | 18–22 | `neutral` | Night-Blue | Explain the mechanism with a zero-jargon everyday metaphor (swing, soup, arch stones). Soft pad plays. |
| **7** | **Ironic Triumph** | `32.00s - 36.50s` | 15–18 | `mock_triumph` | Golden | Snap back to Golden Hour Sunset. Protagonist is vindicated, skeptic is humbled or proven wrong. |
| **8** | **Loop Connector** | `36.50s - 40.50s` | 14–18 | `loop_connector` | Golden | Open connector sentence that flows grammatically directly back into Beat 1. Camera returns to Frame 0. |

---

## 3. Beat 1 Hook Rules: Zero Fluff, Concrete Paradox

### Never Open With:
- ❌ *"Did you know that in 1689..."*
- ❌ *"Have you ever wondered why..."*
- ❌ *"This is the story of..."*
- ❌ *"One day an architect decided to..."*

### Proven Viral Openings:
- ✅ *"He sawed gaps into a railroad every thirty-nine feet."*
- ✅ *"He built four giant stone pillars to hold up a town hall, and left a two-inch air gap at the top."*
- ✅ *"He poured two gallons of cooking oil directly into the stormy sea with a pirate ship right behind him."*
- ✅ *"In 1831, sixty British soldiers marched across a suspension bridge and were immediately ordered to whistle."*

---

## 4. Seamless Verbal & Visual Loop Engineering

A loop is **seamless** when a viewer listening on repeat cannot pinpoint where the video ended and restarted.

### Verbal Connector:
The final sentence of Beat 8 must end on an open grammatical preposition, conjunction, or participle phrase that seamlessly introduces Beat 1.

**Example 1 (Wren Pillars):**
- **Beat 8:** *"...leaving the town council staring upward at daylight..."*
- **Beat 1:** *"...he built four stone pillars to hold up a town hall, and left a two-inch gap at the top!"*
- *(Combined: "...leaving the town council staring upward at daylight he built four stone pillars...")*

**Example 2 (Broughton Suspension Bridge):**
- **Beat 8:** *"...which is why every British army regiment today breaks step on bridges, still..."*
- **Beat 1:** *"...sixty soldiers marched in perfect lockstep across a bridge and made it snap like a twig!"*
- *(Combined: "...still sixty soldiers marched in perfect lockstep across a bridge...")*

### Visual Connector:
- At Frame `TOTAL - 1`, the camera position, camera look target, field of view, lighting, and primary character staging must match **Frame 0 (`LOOP_CAM_POS`, `LOOP_CAM_LOOK`, `LOOP_CAM_FOV`)** within sub-pixel accuracy.
- Over the last 18 frames (`LOOP_XFADE_START`), use smooth interpolation (`smooth` or `smoother`) to ease characters back into their Frame 0 march/pose phase.
