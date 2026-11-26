"""Sparse scene-synced micro-Foley + mastering for the LA shade-balls short."""
import json
import sys
from pathlib import Path
import numpy as np
from scipy import ndimage, signal

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
from dsp import (SR, TAU, ns, tt, st, dbg, pan, widen, place, lp, hp, bp, fades,
                 read_wav, write_wav, integrated, lra, true_peak, rng)

TARGET_LUFS = -14.0
CEIL_DBTP = -1.2


def limiter(x, ceil_db=CEIL_DBTP, look=0.003, rel=0.08):
    c = dbg(ceil_db)
    n = x.shape[1]
    up = np.abs(signal.resample_poly(x, 4, 1, axis=-1)).max(0)
    pk = np.pad(up, (0, max(0, 4 * n - len(up))))[:4 * n].reshape(n, 4).max(1)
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


def ball_clatter(r, dur=0.5):
    t = tt(dur)
    clicks = np.abs(np.sin(TAU * 24 * t)) ** 6
    return fades(bp(r.standard_normal(len(t)), 1600, 5200) * clicks * 0.55, 0.004, 0.03)


def water_splash(r, dur=0.6):
    t = tt(dur)
    hiss = hp(lp(r.standard_normal(len(t)), 6500), 900) * np.exp(-t * 6)
    return fades(hiss * 0.42, 0.005, 0.08)


def paper_snap(r):
    t = tt(0.18)
    snap = bp(r.standard_normal(len(t)), 1800, 7000) * np.exp(-t * 60)
    return fades(snap * 0.5, 0.002, 0.02)


def soft_murmur(r, dur=1.2):
    t = tt(dur)
    return fades(lp(r.standard_normal(len(t)), 520) * np.sin(np.pi * t / dur) * 0.22, 0.05, 0.1)


def shimmer_hum(dur=2.0):
    t = tt(dur)
    return fades((np.sin(TAU * 620 * t) + np.sin(TAU * 933 * t) * 0.5) * 0.10, 0.12, 0.2)


def sub_plunge(dur=1.6):
    t = tt(dur)
    return fades(np.sin(TAU * np.linspace(72, 38, len(t)) * t) * np.sin(np.pi * t / dur) * 0.6, 0.08, 0.25)


def chem_sizzle(r, dur=1.0):
    t = tt(dur)
    return fades(bp(r.standard_normal(len(t)), 2400, 6800) * np.sin(np.pi * t / dur) * 0.3, 0.01, 0.06)


def blueprint_chime():
    t = tt(0.9)
    return fades((np.sin(TAU * 784 * t) + np.sin(TAU * 1175 * t) * 0.5) * np.exp(-t * 4) * 0.35, 0.005, 0.1)


def stamp_thud(r):
    t = tt(0.28)
    body = np.sin(TAU * np.linspace(150, 52, len(t)) * t) * np.exp(-t * 30)
    return fades(body * 0.8 + bp(r.standard_normal(len(t)), 600, 2400) * np.exp(-t * 55) * 0.4, 0.002, 0.03)


def golden_swell(dur=2.5):
    t = tt(dur)
    return fades((np.sin(TAU * 196 * t) * 0.35 + np.sin(TAU * 293.66 * t) * 0.3
                  + np.sin(TAU * 392 * t) * 0.18) * np.sin(np.pi * t / dur), 0.3, 0.4)


def glass_ping(r):
    t = tt(0.35)
    return fades(np.sin(TAU * 1760 * t) * np.exp(-t * 16) * 0.28
                 + bp(r.standard_normal(len(t)), 3000, 8000) * np.exp(-t * 35) * 0.15, 0.004, 0.04)


def resolve_chord():
    t = tt(1.1)
    return fades((np.sin(TAU * 261.63 * t) + np.sin(TAU * 329.63 * t)
                  + np.sin(TAU * 392 * t) + np.sin(TAU * 523.25 * t) * 0.5) * np.exp(-t * 2.2) * 0.22, 0.02, 0.15)


def whip_whoosh(r, dur=0.32):
    t = tt(dur)
    return fades(bp(r.standard_normal(len(t)), 900, 7200) * np.sin(np.pi * t / dur) * 0.4, 0.01, 0.03)


def main():
    meta = json.loads((ROOT / "data/lines.json").read_text(encoding="utf-8"))
    L = meta["lines"]
    voice, sr_v = read_wav(str(ROOT / "data/voice.wav"))
    if voice.ndim == 2:
        voice = voice.mean(axis=0)
    if sr_v != SR:
        raise RuntimeError(f"Expected 48kHz voice.wav, got {sr_v}")
    N = len(voice)
    dur = N / SR
    r = rng(42)
    fx = np.zeros((2, N))
    bed = np.zeros((2, N))

    def at(sig, when, gain=0.25, panv=0.0):
        target = pan(sig, panv) if panv else widen(sig, 0.01)
        place(fx, target, when, gain=gain)

    # Shot 1: cascade clatter + splashes
    at(ball_clatter(r, 0.8), L[0]["start"] + 0.2, 0.34, -0.25)
    at(water_splash(r), L[0]["start"] + 1.2, 0.28, 0.2)
    # Shot 2: more cascade + murmur
    at(ball_clatter(r, 1.1), L[1]["start"] + 0.3, 0.32, 0.15)
    at(soft_murmur(r), L[1]["start"] + 2.0, 0.22)
    # Shot 3: newspaper snap + murmur
    at(paper_snap(r), L[2]["start"] + 0.08, 0.40, -0.3)
    at(soft_murmur(r, 0.9), L[2]["start"] + 1.1, 0.20)
    # Shot 4: shimmer + red-X buzz
    place(bed, widen(shimmer_hum(2.2), 0.012), L[3]["start"] + 0.4)
    # Shot 5: underwater plunge + sizzle
    at(sub_plunge(1.5), L[4]["start"] + 0.05, 0.42)
    at(chem_sizzle(r), L[4]["start"] + 2.4, 0.30, 0.25)
    # Shot 6: blueprint chime + stamp
    at(blueprint_chime(), L[5]["start"] + 0.6, 0.32)
    at(stamp_thud(r), L[5]["end"] - 1.2, 0.40)
    # Shot 7: golden swell + glassy bounce pings
    place(bed, widen(golden_swell(2.8), 0.015), L[6]["start"] + 0.2)
    for k in range(3):
        at(glass_ping(r), L[6]["start"] + 1.0 + k * 1.1, 0.22, -0.2 + k * 0.2)
    # Shot 8: resolve + whip
    at(resolve_chord(), L[7]["start"] + 0.1, 0.32)
    at(whip_whoosh(r), dur - 0.30, 0.42)

    v_env = np.sqrt(ndimage.uniform_filter1d(voice ** 2, ns(0.08)))
    duck = 1.0 / (1.0 + 12.0 * v_env)  # ~-10 LU under voice
    stereo_bg = (bed * 0.40 + fx * 0.60) * duck[None, :]
    v_rms = float(np.sqrt(np.mean(voice ** 2) + 1e-12))
    bg_rms = float(np.sqrt(np.mean(stereo_bg ** 2) + 1e-12))
    margin_db = 20 * np.log10(v_rms / bg_rms)
    mix = st(voice * 0.96) + stereo_bg
    mix[0] = fades(mix[0], 0.005, 0.005)
    mix[1] = fades(mix[1], 0.005, 0.005)
    cur = integrated(mix)
    scaled = mix * dbg(TARGET_LUFS - cur)
    final, _ = limiter(scaled)
    out = ROOT / "data/mix.wav"
    write_wav(str(out), final)

    shots = []
    for i, ln in enumerate(L):
        a = int(round(ln["start"] * 30))
        b = int(round(ln["end"] * 30))
        shots.append({"id": i + 1, "a": a, "b": b})
    (ROOT / "data/shots.json").write_text(json.dumps({
        "flash": [shots[0]["b"], shots[0]["b"] + 4],
        "xfade": [[s["a"], s["a"] + 6] for s in shots[1:]],
        "shots": shots,
    }, indent=2), encoding="utf-8")
    print(f"MIX READY: {out} ({dur:.2f}s) | LUFS={integrated(final):.2f} | "
          f"TP={true_peak(final):.2f}dBTP | Margin={margin_db:.1f}dB", flush=True)


if __name__ == "__main__":
    main()
