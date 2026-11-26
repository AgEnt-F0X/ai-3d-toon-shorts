# Persistent 3D Environment Kits (`library/environments/`)

All shared kits in `engine/kits/` apply `twoTone()` two-tone shaders + `NOINK` sky separation and automatically export `SolidBox[]` bounds so `check_logic.ts` and `check_framing.ts` enforce zero clipping and zero prop occlusion.

---

## 1. `town_hall` (`engine/kits/town_hall/index.ts`)
- **Era / Origin:** 1689 English Market Square (extracted from `wren-pillars-short`).
- **Floor Level:** `floorY = 0.0` (flagstones inside arcade `x = [-5.45, +5.45], z = [-7.85, +7.85]`; cobblestones outside).
- **Beam / Ceiling Clearances:** `TOWN_HALL_BEAM_Y = 4.25 m`, `TOWN_HALL_UPPER_Y = 4.55 m`.
- **Safe Character Zones:**
  - Arcade interior open lane: `x ∈ [-3.9, +3.9]`, `z ∈ [-6.8, +6.2]`.
  - Front market plaza: `x ∈ [-7.5, +7.5]`, `z ∈ [-16.0, -8.5]`.
- **Registered `SolidBox` Colliders:**
  - `pier_-1_*` / `pier_1_*`: Stone piers along `x = ±4.8` (`±0.58` width, `y = 0..4.25`).
  - `rear_pier_*`: Rear arcade piers at `z = 7.2`, `x = ±1.8`.
  - `stall_west` (`[-10.8, 0, -4.2]` to `[-8.2, 2.4, -2.2]`), `stall_east`, `wooden_cart`.
- **Recommended 3-Act Lighting:** `day` (az 72, el 48) $\rightarrow$ `night` (Cutaway at `z = -1..+2` with glowing HDR load arrows) $\rightarrow$ `golden` (az 10, el 9).

---

## 2. `street_1930s` (`engine/kits/street_1930s/index.ts`)
- **Era:** 1920s–1940s Urban Brick & Brownstone Cobblestone Street.
- **Floor Level:** Roadway `floorY = 0.0` (`x ∈ [-4.5, +4.5]`); Sidewalks `y = 0.14` (`|x| ∈ [4.5, 6.35]`).
- **Safe Character Zones:**
  - Center cobblestone street: `x ∈ [-4.0, +4.0]`, `z ∈ [-25, +25]`.
  - Sidewalks (note `y = 0.14` floorY!): `x ∈ [-6.0, -5.2]` and `x ∈ [+5.2, +6.0]`.
- **Registered `SolidBox` Colliders:**
  - `west_buildings`: `x ∈ [-14.2, -6.35]`, `z ∈ [-30, 30]`, `y ∈ [0, 11]`.
  - `east_buildings`: `x ∈ [6.35, 14.2]`, `z ∈ [-30, 30]`, `y ∈ [0, 11]`.
  - `lamp_w_*` / `lamp_e_*`: Curb streetlamps at `x = ±4.85`, `z = -12, 0, 12` (and `+4` on east).
- **Camera Safe Corridor:** `x ∈ [-3.8, +3.8]` along street axis (`z` facing `+Z` or `-Z`) guarantees zero building wall clipping.

---

## 3. `grocery_store` (`engine/kits/grocery_store/index.ts`)
- **Era:** Early 1900s Neighborhood Corner Grocery Interior.
- **Floor Level:** `floorY = 0.0` (timber floorboards `[-8, +8]`). Camera opens from `-Z` looking `+Z`.
- **Safe Character Zones:**
  - Behind counter (shopkeeper): `x ∈ [-1.6, +1.0]`, `z ∈ [0.8, 2.4]` (note: `counter_scale` sits at `x = [1.15, 1.65]` so center/left is unobstructed).
  - Customer side (front of counter): `x ∈ [-2.0, +2.0]`, `z ∈ [-2.6, -0.7]`.
- **Registered `SolidBox` Colliders:**
  - `grocery_counter`: `x ∈ [-2.2, 2.2]`, `y ∈ [0, 0.96]`, `z ∈ [-0.35, 0.45]` (`occludesActors: false` because characters stand taller than `0.96 m`).
  - `counter_scale`: `x ∈ [1.15, 1.65]`, `y ∈ [0.96, 1.26]`, `z ∈ [-0.15, 0.25]` (`occludesActors: true` — warns if placed in front of speaking actor's face!).
  - `rear_shelves`, `produce_crates`, `back_wall`, `barrels_east`.

---

## 4. `bank_interior` (`engine/kits/bank_interior/index.ts`)
- **Era:** 1870s–1910s Victorian Bank Hall & Steel Vault.
- **Floor Level:** `floorY = 0.0` (`[-9, +9]`). Camera opens from `-Z` looking `+Z`.
- **Safe Character Zones:**
  - Teller window opening (center): `x ∈ [-0.9, +0.9]`, `z ∈ [0.85, 2.5]` — teller stands centered in the wide brass-bar opening (`x = -1.25..+1.25`), guaranteeing zero brass bar occlusion!
  - Customer lobby: `x ∈ [-2.2, +2.0]`, `z ∈ [-3.5, -0.8]`.
- **Registered `SolidBox` Colliders:**
  - `bank_counter`: `[-4.8, 0, -0.3]` to `[4.8, 1.02, 0.45]` (`occludesActors: false`).
  - `cage_left` (`x ∈ [-4.5, -1.2]`), `cage_right` (`x ∈ [1.2, 4.5]`) at `y ∈ [1.02, 2.34]`.
  - `vault_back_wall`, `side_desk`.

---

## 5. Historical Scene Benchmarks (`shorts/` Reference Worlds)
- **`wren-pillars-short` (Benchmark):** Gold reference for `town_hall` lighting, shaders, and 8-shot narrative pacing. **Do not modify.**
- **`balloon-sheep-short`:** Versailles Courtyard (1783) with `buildMontgolfierBalloon`, `buildRoyalBalcony`, grass lawn, and sky ascent mechanics.
- **`bridge-whistle-short`:** Broughton Suspension Bridge (1831) over River Irwell (`DECK_Y = 0.85`, `BANK_Y = 0.0`, `WATER_CHAR_Y = -2.05`), riverside townhouses, park cutaway, and warning sign.
