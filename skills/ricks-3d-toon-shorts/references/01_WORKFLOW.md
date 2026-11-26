# 01 — Gated Production Workflow & Versioning

To ensure consistent, high-yield viral shorts without wasted iteration, every short must follow this strict 5-phase gated production pipeline. **Never jump ahead to rendering before all upstream gates have passed and received human approval.**

---

## 1. Versioned Directory & Build Management

Never overwrite or delete working builds! All work is version-controlled:
```
shorts/<short-id>/
├── v1/                       # First full cut
│   ├── VERSION               # "1.0.0"
│   ├── script.json
│   ├── set.ts, stage.ts, takes.ts, solids.ts, look.ts
│   ├── data/                 # voice.wav, words.json, lines.json, voice_env.json, mix.wav
│   ├── review/               # contact sheets, sbs comparisons, stills
│   └── renders/              # v1.mp4
├── v2/                       # Iteration cut (fixes feedback from v1)
│   ├── VERSION               # "2.0.0"
│   ...
└── current -> v2             # Junction / pointer to active version
```

Every project directory contains a `VERSION` file and an `ENGINE` file pointing to `../../engine`.

---

## 2. The 5 Production Phases & Gates

```mermaid
flowchart TD
    P1["Phase 1: Story & Fact-Check"] --> G1{"Gate 1: Script Review"}
    G1 -->|Approved| P2["Phase 2: Art, Cast & Set"]
    G1 -->|Revise| P1
    P2 --> G2{"Gate 2: Set & Solids Review"}
    G2 -->|Approved| P3["Phase 3: Cinematography & Staging"]
    G2 -->|Revise| P2
    P3 --> G3{"Gate 3: Build & Type Check"}
    G3 -->|Passed| P4["Phase 4: Automated Gates & Eyes"]
    G3 -->|Errors| P3
    P4 --> G4{"Gate 4: Scorecard & SBS Review"}
    G4 -->|Approved| P5["Phase 5: Sound Design & Final Render"]
    G4 -->|Bugs| P3
    P5 --> G5["Delivery: Final MP4 + QA Report"]
```

---

### Phase 1: Story & Fact-Check Producer
- **Goal:** Draft the 8-beat script, verify historical facts, synthesize locked single-narrator voiceover, and align words via Whisper.
- **Tools:**
  - Script drafting against `02_STORY_FORMULA.md`.
  - `python tools/voice_align.py` (uses `.faceless-shorts\venv`).
- **Required Artifacts:**
  - `script.json`
  - `data/voice.wav`, `data/words.json`, `data/lines.json`, `data/voice_env.json`
- **Gate 1 Criteria:**
  - Duration between `38.0 s` and `45.0 s`.
  - First word spoken at $\le 0.06\text{ s}$ (Frame 0–2).
  - Beat 8 loop connector grammatically completes Beat 1.
  - Zero historical hallucinations.
  - **Human Checkpoint:** Present script and audio duration to user for approval.

---

### Phase 2: Art, Cast & Set Architect
- **Goal:** Select 3D environment kit from `engine/kits/` or assemble props, position static assets, and define physical solid colliders.
- **Tools:**
  - Costumes from `engine/chars/charparts.ts` and `library/characters/`.
  - 3D Kits from `engine/kits/` and `library/environments/`.
- **Required Artifacts:**
  - `set.ts` (3D environment assembly).
  - `solids.ts` (AABB collider boxes for all tables, counters, walls, railings).
  - `look.ts` (3-Act lighting parameter overrides).
- **Gate 2 Criteria:**
  - `floorY` explicitly defined (e.g. `0.00` or `0.85`).
  - All physical obstacles have corresponding `SolidBox` definitions in `solids.ts`.
  - **Human Checkpoint:** User reviews environment layout and collider bounding volumes.

---

### Phase 3: Director & Cinematographer
- **Goal:** Stage characters and construct 8 camera takes with continuous motivated motion and zero static holds.
- **Tools:**
  - Camera grammar from `03_CAMERA_GRAMMAR.md`.
  - Puppet rig from `engine/chars/rig.ts`.
  - Micro-acting helpers: `saccadeAt`, `idleAlive`, `springImpulse`.
- **Required Artifacts:**
  - `stage.ts` (actor placement, poses, props, gags, expressions).
  - `takes.ts` (8 camera shots, lenses, framing targets).
- **Gate 3 Criteria:**
  - TypeScript compilation: `npm run build` exits 0 with zero errors.
  - Frame counts in `takes.ts` match `data/lines.json` exactly.

---

### Phase 4: Automated Gatekeeper & "Eyes" Verification
- **Goal:** Programmatically prove that zero characters clip solids, float off the floor, or get cut off by camera edges.
- **Tools:**
  - `engine/check/gates.ts` (`checkLogic` + `checkFraming`).
  - `node tools/capture.mjs stills review/fix_ "10,120,240,340,480,560,720,880"`.
  - `python engine/tools/sheet.py review/sheet.jpg 20 10`.
  - `python engine/tools/sbs.py <ref.jpg> <current.jpg> review/sbs_01.jpg`.
- **Gate 4 Criteria:**
  - Scorecard table prints `ALL GATES PASSED (100% READY)`.
  - Logic gate errors: `0`.
  - Framing gate errors: `0`.
  - Dead static holds: `0`.
  - **Human Checkpoint:** User reviews generated contact sheet and side-by-side comparison.

---

### Phase 5: Sound Design & Final Render
- **Goal:** Build sparse micro-Foley soundtrack, render full 30fps MP4, and run post-render QA.
- **Tools:**
  - `python audio/build_soundtrack.py` (`.faceless-shorts\venv`).
  - `node tools/capture.mjs video renders/out.mp4` (`-threads 2`).
  - `python engine/tools/short_qa.py renders/out.mp4 review/qa data/shots.json`.
- **Gate 5 Criteria:**
  - Integrated Loudness: `-14.0 LUFS` ($\pm 0.5\text{ LU}$).
  - True Peak: $\le -1.2\text{ dBTP}$.
  - Frozen spans: `0`.
  - Loop seam delta (Frame 0 vs Frame N-1): $\le 12.0$.
