# Minimal Purposeful SFX-Only Mix (ZERO Background Music) - Sweden Dagen H v2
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

def mk_clock_tick(dur=0.22) -> np.ndarray:
    t = np.linspace(0, dur, int(dur * SR), dtype=np.float32)
    a = np.sin(2 * np.pi * 1650 * t) * np.exp(-t * 48.0)
    b = np.sin(2 * np.pi * 1250 * np.maximum(0.0, t - 0.11)) * np.exp(-np.maximum(0.0, t - 0.11) * 48.0) * (t >= 0.11)
    return (a + b).astype(np.float32)

def mk_horn_whoosh(dur=0.42) -> np.ndarray:
    n = int(dur * SR)
    t = np.linspace(0, dur, n, dtype=np.float32)
    horn = (np.sin(2 * np.pi * 415 * t) + 0.6 * np.sin(2 * np.pi * 523 * t)) * np.minimum(1.0, t / 0.03) * np.exp(-t * 5.2)
    noise = np.random.default_rng(19).normal(0, 0.3, n).astype(np.float32)
    whoosh = np.convolve(noise, np.ones(18) / 18, mode="same").astype(np.float32) * np.maximum(0.0, np.sin(np.pi * t / dur)) ** 1.4
    return (horn * 0.42 + whoosh).astype(np.float32)

def mk_stamp_thunk(dur=0.22) -> np.ndarray:
    t = np.linspace(0, dur, int(dur * SR), dtype=np.float32)
    return (np.sin(2 * np.pi * np.cumsum(140 * np.exp(-t * 18) + 45) / SR) * np.exp(-t * 14.0)).astype(np.float32)

def mk_pa_chime(dur=0.40) -> np.ndarray:
    t = np.linspace(0, dur, int(dur * SR), dtype=np.float32)
    return ((0.7 * np.sin(2 * np.pi * 880 * t) + 0.4 * np.sin(2 * np.pi * 1320 * t)) * np.exp(-t * 6.5)).astype(np.float32)

def mk_brake_squeak(dur=0.26) -> np.ndarray:
    t = np.linspace(0, dur, int(dur * SR), dtype=np.float32)
    return (np.sin(2 * np.pi * (2450 - 400 * t) * t) * np.maximum(0.0, np.sin(np.pi * t / dur)) ** 1.5 * 0.25).astype(np.float32)

def mk_plastic_rip(dur=0.24) -> np.ndarray:
    n = int(dur * SR)
    t = np.linspace(0, dur, n, dtype=np.float32)
    rng = np.random.default_rng(67)
    cr = (rng.normal(0, 1, n) * (rng.random(n) > 0.72)).astype(np.float32)
    return (cr * np.maximum(0.0, np.sin(np.pi * t / dur)) * 0.65).astype(np.float32)

def mk_comic_pop(dur=0.14) -> np.ndarray:
    t = np.linspace(0, dur, int(dur * SR), dtype=np.float32)
    f = 340.0 + 540.0 * (t / dur)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 22.0)).astype(np.float32)

def main():
    data_dir = ROOT / "data"
    voice = read_wav(data_dir / "voice.wav")
    meta = json.loads((data_dir / "lines.json").read_text(encoding="utf-8"))
    lines = meta["lines"]
    n = len(voice)

    sfxL = np.zeros(n, dtype=np.float32)
    sfxR = np.zeros(n, dtype=np.float32)

    # 6 Sparse, Subtle SFX Hits (ZERO Music!)
    # 1. S1 ("in one minute"): Clock tick
    add_ev(sfxL, sfxR, lines[0]["end"] - 0.55, mk_clock_tick(0.22), pan=0.15, gain=0.28)
    # 2. S2 ("totally blind"): Oncoming horn-whoosh pass-by
    add_ev(sfxL, sfxR, lines[1]["end"] - 0.65, mk_horn_whoosh(0.42), pan=0.22, gain=0.26)
    # 3. S3 ("did it anyway"): Heavy stamp THUNK right on impact
    add_ev(sfxL, sfxR, lines[2]["end"] - 0.42, mk_stamp_thunk(0.22), pan=0.05, gain=0.45)
    # 4. S5 ("loudspeakers blared" / "stopped dead"): PA chime + brake squeak
    add_ev(sfxL, sfxR, lines[4]["start"] + 0.85, mk_pa_chime(0.40), pan=-0.18, gain=0.28)
    add_ev(sfxL, sfxR, lines[4]["end"] - 0.55, mk_brake_squeak(0.26), pan=0.15, gain=0.24)
    # 5. S6 ("ripped off the bags"): Crisp plastic bag rip
    add_ev(sfxL, sfxR, lines[5]["start"] + 0.45, mk_plastic_rip(0.24), pan=0.18, gain=0.35)
    # 6. S7 ("Wait..."): Subtle comic blink pop before surprised question
    add_ev(sfxL, sfxR, max(0.05, lines[6]["start"] - 0.08), mk_comic_pop(0.14), pan=0.0, gain=0.28)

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
    print(f"AUDIO MASTERED (v2 ZERO MUSIC, 6 SFX HITS): sfx_peak={s_peak:.4f}, out={mix_p}", flush=True)

if __name__ == "__main__":
    main()
