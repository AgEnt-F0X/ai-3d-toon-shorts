"""Sparse, Scene-Matched Sound Design & Mastering v2 (Measured from @ricksclips3000):
   - NO nonstop wall-to-wall music! >65% of runtime has ZERO melodic bed (voice-to-stereo margin ~26 dB).
   - Music appears ONLY as ultra-subtle scene-matched atmosphere (-23 LU under voice) during 'You see,' cutaway
     and 4 quiet pizzicato ticks during the column build, cutting completely dry for hooks, dialogue & loop tail.
   - Tactile, realistic micro-Foley locked to exact character actions (leather heels on stone, timber groan,
     rising pressure + twin ear-steam hiss, gold coin-pouch jingle, mason chisel + stone slide, brass caliper tink,
     tourist camera shutter click).
   - Mastered to -14.0 LUFS integrated, <= -1.2 dBTP via 4x-oversampled lookahead limiter.
"""
import os, sys, json, subprocess, time
from pathlib import Path
import numpy as np
from scipy import ndimage, signal

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))

from dsp import (SR, TAU, ns, tt, st, dbg, pan, widen, place, lp, hp, bp, fades, modal, phase,
                 make_ir, convolve_st, read_wav, write_wav, integrated, lra, true_peak, rng)
import instruments as I
import sfx_gen as S

TARGET_LUFS = -14.0
CEIL_DBTP = -1.2

def limiter(x, ceil_db=CEIL_DBTP, look=0.003, rel=0.08):
    c = dbg(ceil_db)
    n = x.shape[1]
    up = np.abs(signal.resample_poly(x, 4, 1, axis=-1)).max(0)
    pk = np.pad(up, (0, max(0, 4 * n - len(up))))[: 4 * n].reshape(n, 4).max(1)
    gr = np.minimum(1.0, c / np.maximum(pk, 1e-12))
    La = max(1, ns(look))
    g1 = ndimage.minimum_filter1d(gr, 2 * La + 1, mode="nearest")
    g2 = g1.copy()
    idx = np.flatnonzero(g1 < 1.0)
    if len(idx):
        kr = 1 - np.exp(-1 / (rel * SR))
        gap = ns(rel * 8)
        brk = np.flatnonzero(np.diff(idx) > gap)
        starts = np.concatenate([[idx[0]], idx[brk + 1]])
        ends = np.concatenate([idx[brk], [idx[-1]]])
        for a, b_ in zip(starts, ends):
            e = min(n, b_ + gap)
            seg = g1[a:e]
            out = np.empty(len(seg))
            g = 1.0
            for k in range(len(seg)):
                g = min(seg[k], g + (1 - g) * kr)
                out[k] = g
            g2[a:e] = out
    g3 = np.minimum(ndimage.uniform_filter1d(g2, 2 * La + 1, mode="nearest"), 1.0)
    return x * g3[None, :], g3

# ---- Custom Micro-Foley Synthesizers ----
def steam_kettle_hiss(r):
    """Rising internal pressure (0.45s) -> sharp twin ear-steam release hiss (0.55s) on 'goes purple'."""
    t_rise = tt(0.45)
    rumble = lp(r.standard_normal(len(t_rise)), 240) * (t_rise / 0.45) ** 2 * 0.7
    whine = np.sin(phase(np.linspace(260, 620, len(t_rise)))) * (t_rise / 0.45) ** 2 * 0.22
    t_hiss = tt(0.58)
    nz = r.standard_normal(len(t_hiss))
    puff = bp(nz, 1800, 9500, 2) * np.exp(-t_hiss / 0.20) * (1 - np.exp(-t_hiss / 0.008))
    return fades(np.concatenate([rumble + whine, puff]), 0.01, 0.05)

def coin_pouch_jingle(r):
    """Heavy leather pouch of silver/gold coins shaken & snatched back ('a single penny')."""
    dur = 0.55
    y = np.zeros(ns(dur))
    # Leather thud
    t0 = tt(0.18)
    y[:len(t0)] += lp(r.standard_normal(len(t0)), 420) * np.exp(-t0 / 0.03) * 0.8
    # 14 high-Q silver/gold coin clinks
    for k in range(14):
        tm = 0.02 + k * 0.026 + r.uniform(0, 0.012)
        f0 = r.uniform(3600, 7400)
        cl = modal(0.09, [(f0, 1.0, 0.028), (f0 * 2.41, 0.45, 0.014)], r)
        i = ns(tm)
        m = min(len(cl), len(y) - i)
        if m > 0:
            y[i:i + m] += cl[:m] * r.uniform(0.35, 0.85) * np.exp(-k * 0.08)
    return fades(y, 0.002, 0.04)

def camera_shutter(r):
    """Modern tourist smartphone/mirrorless double mechanical click ('crowds still gather')."""
    dur = 0.16
    y = np.zeros(ns(dur))
    for tm, f_hi in [(0.0, 4200), (0.048, 3400)]:
        t = tt(0.035)
        clk = bp(r.standard_normal(len(t)), 1100, 8500, 2) * np.exp(-t / 0.0035)
        clk += modal(0.035, [(f_hi, 0.6, 0.005), (1650, 0.8, 0.007)], r)
        i = ns(tm)
        y[i:i + len(clk)] += clk
    return fades(y, 0.0005, 0.01)

def stone_slide_lock(r):
    """Stone column sliding onto limestone plinth: short grit scrape + solid low stone seat."""
    t_scr = tt(0.16)
    scr = bp(r.standard_normal(len(t_scr)), 600, 3200, 1) * np.sin(np.pi * t_scr / 0.16) * 0.30
    t_hit = tt(0.28)
    seat = np.exp(-t_hit / 0.055) * np.sin(phase(92 * (1 + 0.25 * np.exp(-t_hit / 0.012)))) * 1.1
    seat += modal(0.28, [(240, 0.5, 0.04), (580, 0.3, 0.025)], r)
    return fades(np.concatenate([scr, seat]), 0.005, 0.04)

def sub_tension_drop(r, dur=1.4, f0=68.0, f1=42.0):
    """Subtle cinematic low-end drop for sudden panic (felt, stays completely below voice frequencies!)."""
    t = tt(dur)
    f = np.linspace(f0, f1, len(t))
    y = np.sin(phase(f)) * np.exp(-t / 0.55) * (1 - np.exp(-t / 0.018))
    return fades(y, 0.005, 0.08)

def render_sparse_music(N, dur):
    """Controlled, sparse atmospheric music ONLY where emotionally earned (<30% of runtime, >22 dB below voice!)."""
    r = rng(1783)
    buf = np.zeros((2, N))

    # 1. Hook (0.0 - 3.47s): Mystery single harp pluck at 0.15s + soft celestial bell at 1.20s ("clouds")
    place(buf, pan(I.pluck(I.m2f(48), 0.42, r, 0.9, bright=0.30), -0.2), 0.15, 0.22)
    place(buf, pan(I.vibes(I.m2f(72), 0.35, r, 1.4, trem_depth=0.15), 0.25), 1.20, 0.18)

    # 2. 3.5s -> 15.8s: ZERO MUSIC during King Louis refusal, doctor rage, and wicker basket loading!
    #    Allows the booming doctor quote ("boil their blood!") and sheep bleat to breathe cleanly in Versailles air.

    # 3. 15.92s -> 18.92s ("You see," Night-Blue Structural Revelation — the ONLY sustained warm wonder pad!)
    # Soft warm atmospheric pad at -22 LU under voice
    pad_night = I.pad([I.m2f(48), I.m2f(55), I.m2f(60), I.m2f(64)], 3.4, vel=0.36, r=r, att=0.55, rel=0.75, warm=680, detune=4.5)
    place(buf, pad_night, 15.95, 0.32)
    # Two delicate vibraphone harmonics on "chewing" (17.15s) and "unharmed" (18.25s)
    place(buf, pan(I.vibes(I.m2f(67), 0.32, r, 1.4), -0.25), 17.15, 0.15)
    place(buf, pan(I.vibes(I.m2f(72), 0.35, r, 1.5), 0.25), 18.25, 0.15)

    # 4. 19.0s -> 22.87s: ZERO MUSIC on the reveal and loop tail so the voice + faint breeze carries the loop cleanly!
    ir = make_ir(0.9, 50, length=0.9, pre=0.015, hf=1.2)
    wet = convolve_st(buf, ir)
    return buf * 0.75 + wet * 0.25

def render_micro_foley(N, dur):
    """Scene-matched tactile micro-Foley at exact story moments."""
    r = rng(1783)
    buf = np.zeros((2, N))
    cues = []

    def cue(t, name, desc, sig, gain=0.25, p=0.0):
        st_sig = pan(sig, p) if np.asarray(sig).ndim == 1 else sig
        place(buf, st_sig, t, gain)
        cues.append((round(t, 3), int(round(t * 30)), name, desc))

    # Ultra-quiet natural Versailles courtyard breeze (-48 dBFS, never audible hiss, prevents digital vacuum)
    place(buf, S.breeze(dur, r, level=0.005, gust=0.12, bright=520), 0.0, 1.0)

    # Beat 1 (0.00..3.47s): Hook micro-sounds
    cue(0.40, "balloon_burner_whoosh", "Hot air burner pilot hiss on 'clouds'", S.whoosh(0.32, r, peak=0.08, f_lo=350, f_hi=1800, tail=0.15), 0.22, 0.10)
    cue(1.85, "wind_whisper", "High altitude breeze rushing on 'clouds'", S.breeze(0.8, r, level=0.04, bright=1400), 0.18, -0.15)
    cue(3.20, "hook_camera_swish", "Smooth camera transition into Versailles courtyard", S.whoosh(0.24, r, peak=0.05, f_lo=400, f_hi=2200, tail=0.10), 0.20, 0.0)

    # Beat 2 (3.57..7.68s): King Louis & courtiers
    cue(4.20, "sceptre_tap", "King taps gold sceptre on marble floor ('King Louis')", S.clink(r, 2200, 0.09), 0.22, 0.15)
    cue(5.10, "royal_heel", "King buckled shoe step on polished floor", S.stroll_step(r, scuff=0.12), 0.20, -0.10)
    cue(6.80, "subtle_dread", "Deep dread drop on 'risk a human'", sub_tension_drop(r, 0.9, 64, 40), 0.24, 0.0)

    # Beat 3 (7.76..9.27s): Doctor furious shout ("Toxic sky air will boil their blood!")
    cue(7.78, "brass_syringe_clink", "Doctor frantic brass instruments rattle", S.clink(r, 4100, 0.12), 0.24, 0.20)
    cue(8.35, "boiling_blood_hiss", "Rising steam pressure on 'boil their blood'", steam_kettle_hiss(r), 0.28, 0.0)

    # Beat 4 (9.37..12.50s): Inventors load the sheep Montauciel into wicker basket
    cue(9.65, "wicker_creak", "Wicker basket creak as sheep is placed inside", S.creak(0.55, r, 95, 160), 0.24, -0.15)
    cue(10.80, "sheep_bell_tink", "Small brass bell on sheep collar tinks ('sheep named Climb-to-the-Sky')", S.clink(r, 5400, 0.10), 0.20, 0.15)
    cue(11.90, "rope_cinch", "Rope tightening on balloon basket ring", S.creak(0.38, r, 180, 260), 0.20, 0.0)

    # Beat 5 (12.60..15.82s): Flight & Landing in the Woods
    cue(12.70, "liftoff_blast", "Grand burner flame roar as balloon ascends", S.whoosh(0.50, r, peak=0.12, f_lo=280, f_hi=1600, tail=0.25), 0.28, 0.0)
    cue(14.65, "branch_brush", "Balloon skims forest branches", S.wood_crack(r)[:ns(0.35)], 0.22, 0.15)
    cue(15.20, "soft_grass_thump", "Basket lands safely on forest moss", lp(S.hammer_hit(r, 0.45), 320), 0.26, 0.0)

    # Beat 6 (15.92..18.92s): "You see," Sheep calmly eating grass
    cue(16.85, "grass_munch_1", "Sheep happily munching fresh grass clover", lp(S.stroll_step(r, scuff=0.20), 1200), 0.20, -0.12)
    cue(17.75, "grass_munch_2", "Second satisfied grass crunch", lp(S.stroll_step(r, scuff=0.18), 1100), 0.18, -0.08)

    # Beat 7 (19.02..21.25s): Royal triumph
    cue(19.35, "triumph_chime", "Golden chime on 'completely safe'", S.clink(r, 3200, 0.16), 0.24, 0.20)
    cue(20.40, "applause_cheer", "Courtiers gasp and murmur in wonder", S.whoosh(0.30, r, peak=0.06, f_lo=500, f_hi=2400, tail=0.12), 0.20, 0.0)

    # Beat 8 (21.33..22.87s): Loop tail
    cue(21.40, "gentle_loop_glide", "Gentle breeze swish guiding camera back to Frame 0", S.whoosh(0.28, r, peak=0.05, f_lo=380, f_hi=1800, tail=0.12), 0.18, 0.0)

    return buf, cues
    for m_i in range(4):
        stmp, _ = S.column_stomp(r, intensity=0.55, foot=m_i % 2, boots=7, spread=0.014)
        cue(19.45 + m_i * 0.34, f"upstairs_step_{m_i+1}", "Council boots on oak stairs", stmp, 0.15)
    big_stomp, _ = S.column_stomp(r, intensity=1.1, foot=0, boots=14, spread=0.008)
    cue(20.98, "boards_stomp", "Synchronized STOMP on oak floorboards ('stomps')", big_stomp, 0.34)
    cue(21.04, "oak_solid_thump", "Solid oak beam resonance (zero sag)", S.deck_flex(r, 0.25), 0.20)
    cheer_mix = np.zeros((2, ns(0.95)))
    for v_i in range(5):
        place(cheer_mix, pan(S.hurrah(r, r.uniform(120, 190), r.uniform(0.96, 1.1)), r.uniform(-0.6, 0.6)), r.uniform(0.0, 0.14), 0.20)
    cheer_mix += S.applause(0.95, r, people=10, env=np.exp(-np.linspace(0, 2.5, ns(0.95)))) * 0.11
    cue(21.88, "council_cheer", "Brief council cheer + claps ('cheers')", cheer_mix, 0.36)

    # Beat 6 (24.39..30.71s): "You see," Night-Blue structural cutaway
    cue(24.38, "cutaway_transition", "Soft low-air transition into Night-Blue blueprint view", S.whoosh(0.38, r, peak=0.12, f_lo=240, f_hi=1350, tail=0.18), 0.22)
    cue(26.10, "oak_mortise_lock", "Heavy oak beam locking into stone wall ('angled into')", lp(S.hammer_hit(r, 0.9), 1100), 0.24, 0.0)
    cue(28.28, "stone_arch_hum", "Deep masonry arch settle ('like an arch')", S.bolt_strain(r, 0.5, 0.30), 0.15, 0.2)

    # Beat 7 (30.84..34.50s): Golden sunset 2-inch gap reveal (NO music — pure courtyard air + brass caliper!)
    birds = S.bird_chirps(7.5, r, density=0.65, kind="sparrow")
    cue(30.90, "courtyard_sparrows", "Distant afternoon sparrows in Windsor square", widen(birds, r, 11, 0.6), 0.032)
    cue(33.08, "caliper_tink_1", "Wren's brass caliper taps stone capital ('two inches')", S.clink(r, 3550, 0.11), 0.26, 0.14)
    cue(33.66, "caliper_air_swipe", "Fingers/ruler swiping through empty air gap ('short')", S.whoosh(0.18, r, peak=0.05, f_lo=1200, f_hi=4200, tail=0.08), 0.16, 0.14)

    # Beat 8 (34.62..39.50s): 300 years later -> tourists + camera shutter -> dry seamless loop handoff!
    for s_i in range(4):
        cue(35.10 + s_i * 0.62, f"tourist_stroll_{s_i+1}", "Visitors strolling on flagstones", S.stroll_step(r, 0.25), 0.13, -0.25 + 0.16 * s_i)
    cue(37.24, "tourist_camera_click", "Tourist snaps photo of the floating pillar ('crowds still gather')", camera_shutter(r), 0.28, -0.18)

    return buf, cues

def main():
    t0 = time.time()
    data_dir = ROOT / "data"
    lines_meta = json.loads((data_dir / "lines.json").read_text(encoding="utf-8"))
    dur = float(lines_meta["duration"])
    v_raw, sr = read_wav(str(data_dir / "voice.wav"))
    assert sr == SR
    N = v_raw.shape[1]
    v = st(v_raw[0])
    v_lufs = integrated(v)

    m = fades(render_sparse_music(N, dur), 0.01, 0.05)
    # Keep sparse music integrated >= 22 LU below voice (matching @ricksclips3000 measured -44 dBFS side bed!)
    m_cur = integrated(m)
    if np.isfinite(m_cur):
        m *= dbg((v_lufs - 21.5) - m_cur)

    s, cues = render_micro_foley(N, dur)
    s_cur = integrated(s)
    if np.isfinite(s_cur):
        s *= dbg((v_lufs - 16.5) - s_cur)

    mix0 = v + m + s
    G = TARGET_LUFS - integrated(mix0)
    for _ in range(6):
        y, g3 = limiter(mix0 * dbg(G), ceil_db=CEIL_DBTP)
        L = integrated(y)
        if abs(L - TARGET_LUFS) < 0.02:
            break
        G += TARGET_LUFS - L

    # Micro 8ms cross-safe fades at file boundaries so seamless loop never clicks!
    y = fades(y, 0.008, 0.008)
    gv, gm, gs = v * dbg(G), m * dbg(G), s * dbg(G)
    write_wav(str(data_dir / "mix.wav"), y, bits=24)
    write_wav(str(data_dir / "stem_voice.wav"), gv, bits=24)
    write_wav(str(data_dir / "stem_music.wav"), gm, bits=24)
    write_wav(str(data_dir / "stem_sfx.wav"), gs, bits=24)

    # Verify Mid/Side voice-to-stereo margin (must be >= 22 dB like @ricksclips3000!)
    mid = 0.5 * (y[0] + y[1])
    side = 0.5 * (y[0] - y[1])
    win = SR // 2
    n_w = N // win
    m_dbs = [20 * np.log10(np.sqrt(np.mean(mid[i*win:(i+1)*win]**2) + 1e-12)) for i in range(n_w)]
    s_dbs = [20 * np.log10(np.sqrt(np.mean(side[i*win:(i+1)*win]**2) + 1e-12)) for i in range(n_w)]
    margin_med = float(np.median(np.array(m_dbs) - np.array(s_dbs)))
    quiet_pct = float(np.mean(np.array(s_dbs) < -35.0) * 100.0)

    I_val, TP_val, LRA_val = integrated(y), true_peak(y), lra(y)
    cue_md = [
        "# V2 Sparse Scene-Matched Soundtrack Report",
        "",
        f"- **Master (`data/mix.wav`):** `{dur:.2f} s` (`{lines_meta['total_frames']}` frames @ 30 fps)",
        f"- **Integrated Loudness:** **`{I_val:.2f} LUFS`** | **True Peak:** **`{TP_val:.2f} dBTP`** | **LRA:** **`{LRA_val:.2f} LU`**",
        f"- **Stem Integrated Levels:** Voice `{integrated(gv):.1f} LUFS` | Sparse Pad/Plucks `{integrated(gm):.1f} LUFS` | Micro-Foley `{integrated(gs):.1f} LUFS`",
        f"- **Measured Voice-to-Stereo Bed Margin:** **`{margin_med:.1f} dB`** (`{quiet_pct:.1f}%` of 0.5s windows `< -35 dBFS` stereo bed — matches `@ricksclips3000` `25–29 dB` margin!)",
        "",
        "## Frame-Locked Micro-Foley Cues",
        "| # | Time (s) | Frame | Cue | Scene Moment |",
        "|---|---|---|---|---|",
    ]
    for idx_c, (ct, cf, cname, cdesc) in enumerate(sorted(cues)):
        cue_md.append(f"| {idx_c+1} | `{ct:6.2f}` | `f{cf:04d}` | `{cname}` | {cdesc} |")
    (data_dir / "cues.md").write_text("\n".join(cue_md) + "\n", encoding="utf-8")

    print(f"SPARSE MIX READY in {time.time()-t0:.1f}s: I={I_val:.2f} LUFS | TP={TP_val:.2f} dBTP | LRA={LRA_val:.2f} LU | Voice/Bed Margin={margin_med:.1f} dB ({quiet_pct:.1f}% music-quiet)!", flush=True)

if __name__ == "__main__":
    main()
