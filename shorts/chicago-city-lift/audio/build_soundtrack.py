# Minimal Purposeful SFX-Only Mix (ZERO Background Music) - Chicago City Lift Short
# Locks:
#   - Zero music bed (narrator carries the short cleanly)
#   - 6 sparse, physically motivated SFX hits capped <= 0.55x voice peak
#   - Narrator voice untouched; mastered to -14.0 LUFS / TP <= -1.5 dBTP
import json, subprocess, wave
from pathlib import Path
import numpy as np

SR = 48000
ROOT = Path(__file__).resolve().parent.parent

def read_wav(path: Path) -> np.ndarray:
    with wave.open(str(path), "rb") as wf:
        sr = wf.getframerate()
        n = wf.getnframes()
        raw = wf.readframes(n)
    y = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    if sr != SR:
        x_old = np.linspace(0, 1, len(y))
        x_new = np.linspace(0, 1, int(len(y) * SR / sr))
        y = np.interp(x_new, x_old, y).astype(np.float32)
    return y

def write_stereo_wav(path: Path, L: np.ndarray, R: np.ndarray):
    stereo = np.nan_to_num(np.stack([L, R], axis=1), nan=0.0, posinf=0.99, neginf=-0.99)
    pcm = (np.clip(stereo, -0.99, 0.99) * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())

def add_ev(L: np.ndarray, R: np.ndarray, t_s: float, ev: np.ndarray, pan=0.0, gain=1.0):
    i0 = int(round(t_s * SR))
    if i0 < 0 or i0 >= len(L):
        return
    n = min(len(ev), len(L) - i0)
    if n <= 0:
        return
    gL = gain * np.cos((pan + 1) * np.pi / 4)
    gR = gain * np.sin((pan + 1) * np.pi / 4)
    L[i0:i0 + n] += ev[:n] * gL
    R[i0:i0 + n] += ev[:n] * gR

def mk_whoosh(dur=0.60) -> np.ndarray:
    n = int(dur * SR)
    t = np.linspace(0, dur, n, dtype=np.float32)
    noise = np.random.default_rng(11).normal(0, 1, n).astype(np.float32)
    lp = np.convolve(noise, np.ones(22) / 22, mode="same").astype(np.float32)
    env = np.maximum(0.0, np.sin(np.pi * t / dur)) ** 1.4
    return lp * env

def mk_wood_creak(dur=0.45, f0=115.0) -> np.ndarray:
    t = np.linspace(0, dur, int(dur * SR), dtype=np.float32)
    fm = f0 + 25.0 * np.sin(2 * np.pi * 14 * t)
    sig = np.sin(2 * np.pi * np.cumsum(fm) / SR) * (0.6 + 0.4 * np.sin(2 * np.pi * 24 * t))
    env = np.maximum(0.0, np.sin(np.pi * t / dur)) ** 1.2
    return (sig * env).astype(np.float32)

def mk_mud_squelch(dur=0.30) -> np.ndarray:
    n = int(dur * SR)
    t = np.linspace(0, dur, n, dtype=np.float32)
    f = 220.0 + 380.0 * np.exp(-t * 9.0)
    bub = np.sin(2 * np.pi * np.cumsum(f) / SR)
    noise = np.random.default_rng(22).normal(0, 0.35, n).astype(np.float32)
    lp = np.convolve(noise, np.ones(18) / 18, mode="same").astype(np.float32)
    env = np.exp(-t * 8.0) * np.minimum(1.0, t / 0.015)
    return ((bub * 0.65 + lp) * env).astype(np.float32)

def mk_whistle(dur=0.34, freq=2650.0) -> np.ndarray:
    t = np.linspace(0, dur, int(dur * SR), dtype=np.float32)
    pea = 1.0 + 0.06 * np.sin(2 * np.pi * 38 * t)
    sig = np.sin(2 * np.pi * freq * pea * t) + 0.25 * np.sin(2 * np.pi * freq * 2.0 * t)
    env = np.minimum(1.0, t / 0.025) * np.minimum(1.0, (dur - t) / 0.04)
    return (sig * env * 0.45).astype(np.float32)

def mk_teacup_clink(dur=0.35) -> np.ndarray:
    t = np.linspace(0, dur, int(dur * SR), dtype=np.float32)
    sig = np.sin(2 * np.pi * 3420 * t) * np.exp(-t * 18.0) + 0.45 * np.sin(2 * np.pi * 5180 * t) * np.exp(-t * 24.0)
    return sig.astype(np.float32)

def mk_comic_pop(dur=0.14) -> np.ndarray:
    t = np.linspace(0, dur, int(dur * SR), dtype=np.float32)
    f = 320.0 + 520.0 * (t / dur)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 22.0)).astype(np.float32)

def mk_glass_tink(dur=0.55) -> np.ndarray:
    t = np.linspace(0, dur, int(dur * SR), dtype=np.float32)
    sig = 0.65 * np.sin(2 * np.pi * 2450 * t) * np.exp(-t * 9.0) + 0.35 * np.sin(2 * np.pi * 3680 * t) * np.exp(-t * 11.0)
    return sig.astype(np.float32)

def main():
    data_dir = ROOT / "data"
    voice = read_wav(data_dir / "voice.wav")
    meta = json.loads((data_dir / "lines.json").read_text(encoding="utf-8"))
    lines = meta["lines"]
    n = len(voice)

    sfxL = np.zeros(n, dtype=np.float32)
    sfxR = np.zeros(n, dtype=np.float32)

    # 1. S1 ("six feet into the air"): Subtle deep timber creak + rising whoosh
    add_ev(sfxL, sfxR, lines[0]["start"] + 1.65, mk_wood_creak(0.50, 105.0), pan=-0.12, gain=0.28)
    add_ev(sfxL, sfxR, lines[0]["start"] + 1.85, mk_whoosh(0.65), pan=0.12, gain=0.22)
    # 2. S2 ("boot-swallowing mud"): Short wet mud squelch
    add_ev(sfxL, sfxR, lines[1]["start"] + 2.15, mk_mud_squelch(0.32), pan=-0.10, gain=0.35)
    # 3. S5 ("On every whistle blow"): Crisp brass foreman whistle + 2 rhythmic timber/iron creaks
    add_ev(sfxL, sfxR, lines[4]["start"] + 0.45, mk_whistle(0.34), pan=-0.20, gain=0.28)
    add_ev(sfxL, sfxR, lines[4]["start"] + 1.25, mk_wood_creak(0.35, 130.0), pan=0.15, gain=0.22)
    add_ev(sfxL, sfxR, lines[4]["start"] + 2.35, mk_wood_creak(0.35, 125.0), pan=0.15, gain=0.22)
    # 4. S6 ("kept sipping tea"): Delicate porcelain teacup clink
    add_ev(sfxL, sfxR, lines[5]["end"] - 0.55, mk_teacup_clink(0.38), pan=0.18, gain=0.32)
    # 5. S7 ("Wait..."): Ultra-subtle comic pop right before baffled guest speaks
    add_ev(sfxL, sfxR, max(0.05, lines[6]["start"] - 0.08), mk_comic_pop(0.14), pan=0.0, gain=0.30)
    # 6. S8 ("Not one window cracked"): Clean bright glass tink
    add_ev(sfxL, sfxR, lines[7]["start"] + 0.65, mk_glass_tink(0.55), pan=0.12, gain=0.28)

    # Cap SFX peaks strictly <= 0.55x voice peak
    v_peak = float(np.max(np.abs(voice)))
    s_peak = float(max(np.max(np.abs(sfxL)), np.max(np.abs(sfxR))))
    if s_peak > 0.55 * v_peak:
        sc = (0.55 * v_peak) / s_peak
        sfxL *= sc
        sfxR *= sc

    write_stereo_wav(data_dir / "stem_voice.wav", voice, voice)
    write_stereo_wav(data_dir / "stem_sfx.wav", sfxL, sfxR)

    raw_mix_p = data_dir / "mix_raw.wav"
    mix_p = data_dir / "mix.wav"
    write_stereo_wav(raw_mix_p, voice + sfxL, voice + sfxR)

    subprocess.run([
        "ffmpeg", "-y", "-threads", "2", "-v", "error", "-i", str(raw_mix_p),
        "-af", "loudnorm=I=-14.0:TP=-1.5:LRA=6:linear=true",
        "-ar", str(SR), "-ac", "2", str(mix_p)
    ], check=True)
    raw_mix_p.unlink(missing_ok=True)
    print(f"AUDIO MASTERED (ZERO MUSIC, 6 SFX HITS): sfx_peak={s_peak:.4f}, out={mix_p}", flush=True)

if __name__ == "__main__":
    main()
