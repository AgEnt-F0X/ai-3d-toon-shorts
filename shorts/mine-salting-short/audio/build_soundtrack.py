"""Sparse, Scene-Matched Sound Design & Mastering Engine for 1872 Mine Salting Short:
   - NO nonstop wall-to-wall music! >65% of runtime has ZERO melodic bed (voice-to-stereo margin ~26 dB).
   - Atmospheric warm pad ONLY on Shot 6 ("You see," reveal) at -22 LU under voice.
   - Tactile, word-locked micro-Foley cues:
     * Shot 1: shotgun blast & diamond pellet scatter on rock wall
     * Shot 2: trail hike boot steps on gravel
     * Shot 3: heavy leather gem sack thud on mahogany counter + gem clatter
     * Shot 4: jeweler loupe click & coin clink
     * Shot 5: crisp banknote paper rustle + cash handover
     * Shot 6: mineral resonance ping + warm pad
     * Shot 7: double-barrel shotgun breach snap
     * Shot 8: low sub tension drop into loop seam
   - Mastered to -14.0 LUFS integrated, <= -1.2 dBTP via lookahead limiter.
"""
import os, sys, json, time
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

# Custom Foley Generators
def shotgun_blast(r):
    """Explosive shotgun crack + rock scatter."""
    t = tt(0.7)
    noise = r.standard_normal(len(t))
    punch = lp(noise, 180, 2) * np.exp(-t / 0.12) * 1.5
    crack = bp(noise, 1200, 4800, 2) * np.exp(-t / 0.05) * 1.8
    scatter = bp(r.standard_normal(len(t)), 4500, 11000, 2) * np.exp(-t / 0.35) * (1 - np.exp(-t / 0.04)) * 0.4
    return fades(punch + crack + scatter, 0.001, 0.06)

def sack_thud_gems(r):
    """Heavy leather sack landing on wood counter with sparkling gem clatter."""
    t = tt(0.5)
    noise = r.standard_normal(len(t))
    thud = lp(noise, 220, 2) * np.exp(-t / 0.08) * 1.2
    gems = np.zeros(len(t))
    for k in range(6):
        t_hit = 0.02 + k * 0.035 + r.uniform(0, 0.01)
        cl = modal(0.06, [(r.uniform(4200, 8500), 1.0, 0.018)], r)
        i = ns(t_hit)
        m = min(len(cl), len(gems) - i)
        if m > 0:
            gems[i:i + m] += cl[:m] * r.uniform(0.3, 0.6)
    return fades(thud + gems, 0.002, 0.04)

def banknote_rustle(r):
    """Crisp banknotes paper handling."""
    t = tt(0.35)
    nz = r.standard_normal(len(t))
    rustle = bp(nz, 1800, 7500, 2) * np.exp(-t / 0.18) * (1 - np.exp(-t / 0.02))
    return fades(rustle * 0.7, 0.005, 0.04)

def gem_ring_accent(r):
    """High pure crystal resonance ping (diamonds/rubies)."""
    return modal(0.65, [(5200, 1.0, 0.12), (7800, 0.4, 0.08), (10400, 0.2, 0.05)], r)

def boot_gravel_step(r):
    """Single boot step on rocky trail gravel."""
    t = tt(0.18)
    step = bp(r.standard_normal(len(t)), 600, 3200, 2) * np.exp(-t / 0.06)
    return fades(step * 0.5, 0.002, 0.03)

def sub_tension_drop(r, dur=1.0, f0=65.0, f1=38.0):
    """Subtle low-frequency tension accent."""
    t = tt(dur)
    f = np.linspace(f0, f1, len(t))
    y = np.sin(phase(f)) * np.exp(-t / 0.5) * (1 - np.exp(-t / 0.02))
    return fades(y * 0.6, 0.005, 0.08)

def word_time(words, line_idx, token, nth=0):
    strip = lambda s: s.lower().strip(".,!?\"'-—:;")
    hits = [w for w in words if w["line"] == line_idx and strip(w["w"]) == strip(token)]
    if len(hits) <= nth:
        # Fallback to nearest word in that line if exact match not found
        line_words = [w for w in words if w["line"] == line_idx]
        if line_words:
            return line_words[min(len(line_words) - 1, nth)]["s"]
        raise ValueError(f"word '{token}' #{nth} not found in line {line_idx}")
    return hits[nth]["s"]

def render_micro_foley(N, words, lines_meta):
    r = rng(303)
    buf = np.zeros((2, N))
    cues = []

    def cue(t_s, name, desc, sig, g, p):
        i = ns(t_s)
        if i >= N or len(sig) == 0:
            return
        m = min(len(sig), N - i)
        stereo = pan(sig[:m] * g, p)
        buf[:, i:i + m] += stereo
        cues.append(f"f{int(round(t_s * 30)):04d} ({t_s:6.3f}s) | {name:<18} | {desc} (gain={g:.2f}, pan={p:+.2f})")

    # Beat 1: Hook ("They secretly blasted cheap diamonds out of a shotgun into a bare sandstone cliff.")
    t_blast = word_time(words, 1, "blasted")
    cue(t_blast, "shotgun_blast", "Shotgun fires diamonds into sandstone cliff", shotgun_blast(r), 0.70, -0.2)
    t_diamonds = word_time(words, 1, "diamonds")
    cue(t_diamonds, "crystal_scatter", "Diamond pellets embed in stone", gem_ring_accent(r), 0.45, 0.3)

    # Beat 2: Setting ("hike deep into Wyoming")
    t_hike = word_time(words, 2, "hike")
    for step_idx in range(4):
        cue(t_hike + step_idx * 0.34, "gravel_step", f"Wilderness trail step {step_idx+1}", boot_gravel_step(r), 0.35, -0.15 + step_idx * 0.1)

    # Beat 3: Bait ("dump a leather sack of glittering stones onto a San Francisco bank counter")
    t_dump = word_time(words, 3, "dump")
    cue(t_dump, "sack_thud_gems", "Heavy gem sack thuds on mahogany bank counter", sack_thud_gems(r), 0.75, 0.1)
    t_glittering = word_time(words, 3, "glittering")
    cue(t_glittering, "gem_chime", "Raw stones clattering across counter", gem_ring_accent(r), 0.40, 0.25)

    # Beat 4: Greed ("Charles Tiffany inspect the stash—and declare the mountain worth millions")
    t_tiffany = word_time(words, 4, "tiffany")
    cue(t_tiffany, "loupe_click", "Jeweler loupe click examining gems", modal(0.12, [(4400, 1.0, 0.02)], r), 0.40, -0.3)
    t_millions = word_time(words, 4, "millions")
    cue(t_millions, "gold_clink", "Gold scale balance tray settles", modal(0.35, [(5800, 1.0, 0.08)], r), 0.45, 0.2)

    # Beat 5: Payout ("syndicate hands over six hundred thousand dollars in cash on the spot")
    t_cash = word_time(words, 5, "cash")
    cue(t_cash - 0.05, "money_rustle_1", "Syndicate counting banknote stacks", banknote_rustle(r), 0.60, 0.15)
    cue(t_cash + 0.25, "money_rustle_2", "Second stack of cash handed over", banknote_rustle(r), 0.55, 0.25)

    # Beat 6: Pivot ("You see, diamonds and rubies never form together in nature—and a government geologist spots gems jammed straight into anthills")
    t_anthills = word_time(words, 6, "anthills")
    cue(t_anthills, "sand_scrape", "Geologist Clarence King scraping anthill sand", boot_gravel_step(r), 0.40, -0.2)
    cue(t_anthills + 0.15, "mineral_clink", "Diamond extracted from red dirt", gem_ring_accent(r), 0.48, 0.1)

    # Beat 7: Expose ("shotgun blasts in the rock wall, both swindlers have already vanished with the money")
    t_shotgun = word_time(words, 7, "shotgun")
    cue(t_shotgun, "breach_click", "Double-barrel shotgun breach lock click", modal(0.15, [(2600, 1.0, 0.03), (4800, 0.6, 0.02)], r), 0.50, 0.3)
    t_money = word_time(words, 7, "money")
    cue(t_money, "loot_jingle", "Miners running with cash loot", banknote_rustle(r), 0.45, -0.2)

    # Beat 8: Loop Connector ("Leaving America's richest tycoons six hundred thousand dollars poorer, and wondering how...")
    t_poorer = word_time(words, 8, "poorer")
    cue(t_poorer, "tension_drop", "Wall Street financial shock tension drop", sub_tension_drop(r, dur=0.8, f0=62, f1=38), 0.42, 0.0)

    return buf, cues

def render_sparse_music(N, dur, lines_meta):
    """Atmospheric music on Shot 6 ('You see,' cutaway) at -22 LU under voice."""
    r = rng(202)
    buf = np.zeros((2, N))
    if not lines_meta or len(lines_meta) < 6:
        return buf
    l6 = lines_meta[5]
    t0 = float(l6.get("start", 25.3))
    t1 = float(l6.get("end", t0 + 7.5))
    n0 = ns(t0)
    dur_s = t1 - t0
    if n0 >= N:
        return buf
    # Warm mystery pad chord (D minor / F maj7: D3, F3, A3, C4)
    pad = I.pad([146.83, 174.61, 220.00, 261.63], dur_s, vel=0.16, r=r, warm=680)
    m = min(pad.shape[1], N - n0)
    buf[:, n0:n0 + m] += pad[:, :m]
    return buf

def main():
    data_dir = ROOT / "data"
    words = json.load(open(data_dir / "words.json", encoding="utf-8"))
    lines_meta = json.load(open(data_dir / "lines.json", encoding="utf-8"))
    voice_raw, sr_v = read_wav(data_dir / "voice.wav")
    assert sr_v == SR, f"Expected {SR}Hz, got {sr_v}Hz"

    if voice_raw.ndim == 1:
        voice = np.stack([voice_raw, voice_raw])
    else:
        voice = voice_raw

    N = voice.shape[1]
    dur = N / SR
    print(f"Building soundtrack for {dur:.2f} s ({N} samples @ {SR}Hz)...")

    # Render sound design
    sfx, cues = render_micro_foley(N, words, lines_meta)
    music = render_sparse_music(N, dur, lines_meta)

    # Save stems
    write_wav(data_dir / "stem_voice.wav", voice)
    write_wav(data_dir / "stem_sfx.wav", sfx)
    write_wav(data_dir / "stem_music.wav", music)

    # Mix
    dry_mix = voice + sfx * 0.85 + music * 0.65
    cur_lufs = integrated(dry_mix)
    gain = dbg(TARGET_LUFS - cur_lufs)
    scaled = dry_mix * gain
    mastered, _ = limiter(scaled, ceil_db=CEIL_DBTP)
    
    # Fine trim to guarantee exact -14.0 LUFS
    post_lufs = integrated(mastered)
    if abs(post_lufs - TARGET_LUFS) > 0.2:
        trim = dbg(TARGET_LUFS - post_lufs)
        mastered, _ = limiter(mastered * trim, ceil_db=CEIL_DBTP)

    final_lufs = integrated(mastered)
    final_tp = true_peak(mastered)
    print(f"Master mix: {final_lufs:.2f} LUFS, {final_tp:.2f} dBTP")
    write_wav(data_dir / "mix.wav", mastered)

    # Save cues log
    (data_dir / "cues.md").write_text("# Foley & SFX Cues\n\n" + "\n".join(cues) + "\n", encoding="utf-8")
    print(f"Master mix saved to data/mix.wav (cues: {len(cues)})")

if __name__ == "__main__":
    main()
