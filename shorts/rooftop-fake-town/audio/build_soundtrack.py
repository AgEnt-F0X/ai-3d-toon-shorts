# Minimal Purposeful SFX-Only Mix (ZERO Background Music) - Rooftop Fake Town (1942)
# Locks:
#   - Zero music bed (narrator voice carries cleanly)
#   - 6 crisp, subtle SFX hits capped <= 0.55x voice peak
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

def mk_wood_knock(dur=0.22) -> np.ndarray:
    t = np.linspace(0, dur, int(dur * SR), dtype=np.float32)
    k1 = np.sin(2 * np.pi * 420 * t) * np.exp(-t * 36.0)
    t2 = np.maximum(0.0, t - 0.10)
    k2 = np.sin(2 * np.pi * 510 * t2) * np.exp(-t2 * 40.0) * (t >= 0.10)
    return (k1 + 0.85 * k2).astype(np.float32)

def mk_prop_rivet(dur=0.45) -> np.ndarray:
    t = np.linspace(0, dur, int(dur * SR), dtype=np.float32)
    prop = (0.35 * np.sin(2 * np.pi * 105 * t) + 0.20 * np.sin(2 * np.pi * 210 * t)) * np.sin(np.pi * t / dur)
    t_hit = np.maximum(0.0, t - 0.14)
    rivet = np.sin(2 * np.pi * 2250 * t_hit) * np.exp(-t_hit * 52.0) * (t >= 0.14)
    return (prop + 0.55 * rivet).astype(np.float32)

def mk_steam_pffft(dur=0.26) -> np.ndarray:
    n = int(dur * SR)
    t = np.linspace(0, dur, n, dtype=np.float32)
    noise = np.random.default_rng(42).normal(0, 0.35, n).astype(np.float32)
    hiss = noise - np.convolve(noise, np.ones(10) / 10, mode="same").astype(np.float32)
    env = np.minimum(1.0, t / 0.025) * np.exp(-t * 13.0)
    return (hiss * env).astype(np.float32)

def mk_hangar_chime(dur=0.38) -> np.ndarray:
    t = np.linspace(0, dur, int(dur * SR), dtype=np.float32)
    return ((0.65 * np.sin(2 * np.pi * 660 * t) + 0.35 * np.sin(2 * np.pi * 990 * t)) * np.exp(-t * 7.5)).astype(np.float32)

def mk_comic_pop(dur=0.14) -> np.ndarray:
    t = np.linspace(0, dur, int(dur * SR), dtype=np.float32)
    f = 340.0 + 540.0 * (t / dur)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 22.0)).astype(np.float32)

def mk_flyby_fade(dur=0.55) -> np.ndarray:
    t = np.linspace(0, dur, int(dur * SR), dtype=np.float32)
    freq = 165.0 - 45.0 * (t / dur)
    hum = (0.65 * np.sin(2 * np.pi * np.cumsum(freq) / SR) + 0.3 * np.sin(2 * np.pi * 2 * np.cumsum(freq) / SR))
    env = np.maximum(0.0, np.sin(np.pi * t / dur)) ** 1.3
    return (hum * env * 0.45).astype(np.float32)

def main():
    data_dir = ROOT / "data"
    voice = read_wav(data_dir / "voice.wav")
    meta = json.loads((data_dir / "lines.json").read_text(encoding="utf-8"))
    lines = meta["lines"]
    n = len(voice)

    sfxL = np.zeros(n, dtype=np.float32)
    sfxR = np.zeros(n, dtype=np.float32)

    # 6 Sparse, Purposeful SFX Hits (ZERO Music!)
    # 1. S1 ("fake town on its roof"): Hollow wood-prop knock-clack
    add_ev(sfxL, sfxR, lines[0]["end"] - 0.70, mk_wood_knock(0.22), pan=0.10, gain=0.32)
    # 2. S2 ("three hundred planes"): Soft distant propeller hum + metal rivet tap
    add_ev(sfxL, sfxR, lines[1]["start"] + 1.25, mk_prop_rivet(0.45), pan=-0.12, gain=0.28)
    # 3. S4 ("vents painted like hydrants"): Tiny comic steam pffft! hiss
    add_ev(sfxL, sfxR, lines[3]["end"] - 0.55, mk_steam_pffft(0.26), pan=0.18, gain=0.40)
    # 4. S5 ("right underneath"): Subtle mechanical conveyor / hangar chime
    add_ev(sfxL, sfxR, lines[4]["end"] - 0.75, mk_hangar_chime(0.38), pan=0.0, gain=0.25)
    # 5. S6 ("Wait..."): Subtle comic blink pop right after 240 ms pre-twist silence
    add_ev(sfxL, sfxR, max(0.05, lines[5]["start"] - 0.06), mk_comic_pop(0.14), pan=0.0, gain=0.28)
    # 6. S8 ("secret for three years"): Soft distant plane flyby fade (clean silence tail preserved)
    add_ev(sfxL, sfxR, lines[7]["start"] + 0.60, mk_flyby_fade(0.55), pan=0.20, gain=0.26)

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
    print(f"AUDIO MASTERED (ZERO MUSIC, 6 WWII SFX HITS): sfx_peak={s_peak:.4f}, out={mix_p}", flush=True)

if __name__ == "__main__":
    main()
