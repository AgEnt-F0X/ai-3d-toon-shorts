# Persistent Character Catalog (`library/characters/`)

Every cast member in `ricks-3d-toon-shorts` shares exact `3.5 HH` (adult) / `3.47 HH` (stout) / `2.85 HH` (kid) proportions inside `engine/chars/charparts.ts`, rendered on a `600x1000` design canvas mapped at `SU = 0.00215` m/unit.

## Universal Landmark Offsets (at `scale = 1.0`, grounded at `y_base`)

| Build | Base Height (`y_base` to Crown) | `headTop` (incl. Hat) | `faceCenter` | Shoulder Half-Width | Ink Outline Base |
|---|---|---|---|---|---|
| **`adult`** (`3.5 HH`) | `1.67 m` | `1.89 m` (`2.02 m` w/ Shako) | `1.43 m` | `0.28 m` | `5% W` (`#241726`) |
| **`stout`** (`3.47 HH`) | `1.67 m` | `1.95 m` (`2.04 m` w/ Top Hat) | `1.43 m` | `0.34 m` | `5% W` (`#241726`) |
| **`kid`** (`2.85 HH`) | `1.30 m` | `1.44 m` | `1.12 m` | `0.22 m` | `5% W` (`#241726`) |

## Reusable Cast Registry

| ID | Display Name | Era | Outfit Preset | Key Accessories | Origin |
|---|---|---|---|---|---|
| `architect_wren` | Master Architect | 1680s Europe | `WREN` | Tricorn + wig, blueprint, quill | `wren-pillars-short` |
| `mayor_1689` | Town Mayor | 1680s Europe | `MAYOR` | Ermine fur, gold collar, cane, coinbag | `wren-pillars-short` |
| `mason_1689` | Stonemason | 1680s Europe | `MASON` | Leather apron, mallet | `wren-pillars-short` |
| `king_louis_xvi` | King Louis XVI | 1780s France | `LOUIS_XVI` | Purple royal coat, ermine, spyglass | `balloon-sheep-short` |
| `versailles_doctor` | Royal Physician | 1780s France | `DOCTOR_1700S` | Black coat, tricorn, pocket chain | `balloon-sheep-short` |
| `redcoat_soldier_1831` | Redcoat Private | 1831 Britain | `REDCOAT_SOLDIER` | Tall black shako, crossbelts, musket | `bridge-whistle-short` |
| `redcoat_sergeant_1831` | Drill Sergeant | 1831 Britain | `REDCOAT_SERGEANT` | Gold epaulettes, moustache, `purpleLevel` | `bridge-whistle-short` |
| `british_officer_1831` | War Office Officer | 1831 Britain | `BRITISH_OFFICER` | Navy coat, bicorn, mallet | `bridge-whistle-short` |
| `banker_1870s` | Victorian Banker | 1870s | `BANKER_1870S` | Top hat, burgundy vest, coinbag, scales | `bank_interior` kit |
| `grocer_1930s` | Corner Shop Grocer | 1930s | `GROCER_1930S` | White shirt, green vest, apron, cap | `grocery_store` kit |
| `worker_1930s` | Street Pedestrian | 1930s | `WORKER_1930S` | Flat cap, wool coat | `street_1930s` kit |
| `modern_tourist` | Plaza Tourist | 2020s | `MODERN_TOURIST` | Orange jacket, cap, camera strap, phone | `wren-pillars-short` |

## Standard Expressions & Visual Gags
- **Expressions (`Expr`):** `neutral`, `smirk`, `sly`, `stern`, `rage`, `alarm`, `nervous`, `grin`, `laugh`, `proud`, `awe`.
- **Liquid Purple Fill Gag (`purpleLevel: 0..1`):** Fills the bean head from chin to crown with `#8742e6` + `#5e22b8` meniscus, paired with `fxSteam` 45-degree temple steam clouds.
- **Zero Googly Eyes:** Always uses crisp black dots, half-lids, slits, or high V-brows (`#241726`) and rectangular gridded teeth on `rage`.
