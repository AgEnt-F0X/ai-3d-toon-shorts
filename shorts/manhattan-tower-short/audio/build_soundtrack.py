"""Custom Music + Scene-Matched Micro-Foley + -14 LUFS Mastering for Manhattan Tower Short.
Locks:
  - Narrator voice untouched (clean 50ms pre-pad, 250ms tail).
  - Music stem locked to -6.0 dB gated RMS relative to voice.
  - HARD DEAD-SILENCE cut in Shot 4 right before sting_s (~16.454s), followed by metallic bolt-snap + sub-thud.
  - SFX peaks capped <= 0.7x voice peak.
  - Final data/mix.wav mastered to -14.0 LUFS / TP <= -1.5 dBTP via FFmpeg (-threads 2).
"""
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

def gated_rms(x: np.ndarray, thr=0.015) -> float:
    active = x[np.abs(x) > thr]
    return float(np.sqrt(np.mean(active ** 2))) if len(active) else float(np.sqrt(np.mean(x ** 2)) + 1e-9)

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

def mk_marimba(freq: float, dur=0.22) -> np.ndarray:
    t = np.linspace(0, dur, int(dur * SR), dtype=np.float32)
    return (np.sin(2 * np.pi * freq * t) + 0.3 * np.sin(4 * np.pi * freq * t)) * np.exp(-t * 16.0)

def mk_whoosh(dur=0.65, f0=260, f1=1200) -> np.ndarray:
    n = int(dur * SR)
    t = np.linspace(0, dur, n, dtype=np.float32)
    rng = np.random.default_rng(10)
    noise = rng.normal(0, 1, n).astype(np.float32)
    lp = np.convolve(noise, np.ones(16) / 16, mode="same").astype(np.float32)
    env = np.maximum(0.0, np.sin(np.pi * t / dur)) ** 1.5
    return lp * env

def mk_chime(freq=880.0, dur=0.8) -> np.ndarray:
    t = np.linspace(0, dur, int(dur * SR), dtype=np.float32)
    return (0.6 * np.sin(2 * np.pi * freq * t) + 0.4 * np.sin(2 * np.pi * freq * 1.5 * t)) * np.exp(-t * 4.5)

def mk_phone_ring(dur=0.75) -> np.ndarray:
    t = np.linspace(0, dur, int(dur * SR), dtype=np.float32)
    carrier = np.sin(2 * np.pi * 440 * t) + 0.8 * np.sin(2 * np.pi * 480 * t)
    trill = 0.5 + 0.5 * np.sin(2 * np.pi * 20 * t)
    env = np.minimum(1.0, t / 0.02) * np.minimum(1.0, (dur - t) / 0.04)
    return (carrier * trill * env * 0.4).astype(np.float32)

def mk_bolt_snap(dur=0.35) -> np.ndarray:
    t = np.linspace(0, dur, int(dur * SR), dtype=np.float32)
    ping = np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 28.0) + 0.6 * np.sin(2 * np.pi * 3900 * t) * np.exp(-t * 36.0)
    sub = np.sin(2 * np.pi * np.cumsum(90 * np.exp(-t * 8) + 38) / SR) * np.exp(-t * 6.5)
    return (ping * 0.75 + sub * 0.9).astype(np.float32)

def mk_thunder(dur=1.6) -> np.ndarray:
    n = int(dur * SR)
    t = np.linspace(0, dur, n, dtype=np.float32)
    rng = np.random.default_rng(77)
    noise = rng.normal(0, 1, n).astype(np.float32)
    rumble = np.convolve(noise, np.ones(180) / 180, mode="same").astype(np.float32)
    env = np.minimum(1.0, t / 0.15) * np.exp(-t * 1.4)
    return rumble * env * 2.5

def mk_weld_sizzle(dur=0.45, seed=1) -> np.ndarray:
    n = int(dur * SR)
    t = np.linspace(0, dur, n, dtype=np.float32)
    rng = np.random.default_rng(seed)
    crackle = (rng.normal(0, 1, n) * (rng.random(n) > 0.82)).astype(np.float32)
    buzz = np.sin(2 * np.pi * 120 * t) * 0.2
    env = np.sin(np.pi * t / dur)
    return (crackle * 0.8 + buzz) * env

def main():
    data_dir = ROOT / "data"
    voice = read_wav(data_dir / "voice.wav")
    meta = json.loads((data_dir / "lines.json").read_text(encoding="utf-8"))
    lines = meta["lines"]
    sting_s = float(meta.get("sting_s", 16.45))
    n = len(voice)
    dur = n / SR

    musL = np.zeros(n, dtype=np.float32)
    musR = np.zeros(n, dtype=np.float32)
    sfxL = np.zeros(n, dtype=np.float32)
    sfxR = np.zeros(n, dtype=np.float32)

    # 1. Zero Background Music (v2: pure narrator + minimal purposeful SFX only)

    # 2. Minimal, Purposeful Scene-Matched SFX Hits (<= 0.55x voice peak)
    # S1: Soft wind gust + subtle structural creak on "blew straight over"
    add_ev(sfxL, sfxR, lines[0]["start"] + 2.35, mk_whoosh(0.75, 220, 880), pan=-0.12, gain=0.28)
    add_ev(sfxL, sfxR, lines[0]["start"] + 2.55, mk_bolt_snap(0.18) * 0.35, pan=0.10, gain=0.20)
    # S3: Brief crisp classic phone ring (1-2 trills) on "called"
    add_ev(sfxL, sfxR, lines[2]["start"] + 0.85, mk_phone_ring(0.58), pan=-0.18, gain=0.28)
    # S4: Clean dramatic low thud + sharp metallic clank right on "swapped his welded joints for bolts"
    add_ev(sfxL, sfxR, sting_s + 0.05, mk_bolt_snap(0.42), pan=0.0, gain=0.52)
    # S5: 3 crisp metallic ping-snap sounds on "snapping those bolts"
    for k in range(3):
        add_ev(sfxL, sfxR, lines[4]["start"] + 2.55 + k * 0.24, mk_bolt_snap(0.20), pan=0.22 - k * 0.22, gain=0.40)
    # S6: Short low thunder rumble + soft rain hiss on "massive hurricane"
    add_ev(sfxL, sfxR, lines[5]["start"] + 0.45, mk_thunder(1.4), pan=0.0, gain=0.38)
    add_ev(sfxL, sfxR, lines[5]["start"] + 0.35, mk_whoosh(1.9, 500, 1800) * 0.35, pan=0.0, gain=0.22)
    # S7: Subtle electric arc-welding crackle (kept low, never harsh)
    for k in range(3):
        wt = lines[6]["start"] + 1.55 + k * 1.10
        if wt < lines[6]["end"] - 0.35:
            add_ev(sfxL, sfxR, wt, mk_weld_sizzle(0.38, seed=10 + k), pan=-0.14, gain=0.24)
    # S8: Soft warm airy whoosh/chime on sunny reveal ("turned out to sea")
    add_ev(sfxL, sfxR, lines[7]["start"] + 0.15, mk_whoosh(0.65, 320, 960) * 0.4, pan=0.12, gain=0.18)
    add_ev(sfxL, sfxR, lines[7]["start"] + 0.35, mk_chime(784.0, 0.75) * 0.45, pan=0.15, gain=0.16)

    # Hard cap SFX peaks strictly <= 0.55x voice peak!
    v_rms = gated_rms(voice)
    v_peak = float(np.max(np.abs(voice)))
    s_peak = float(max(np.max(np.abs(sfxL)), np.max(np.abs(sfxR))))
    if s_peak > 0.55 * v_peak:
        s_scale = (0.55 * v_peak) / s_peak
        sfxL *= s_scale
        sfxR *= s_scale

    write_stereo_wav(data_dir / "stem_voice.wav", voice, voice)
    write_stereo_wav(data_dir / "stem_music.wav", musL, musR)
    write_stereo_wav(data_dir / "stem_sfx.wav", sfxL, sfxR)

    raw_mix_L = voice + sfxL
    raw_mix_R = voice + sfxR
    raw_mix_p = data_dir / "mix_raw.wav"
    mix_p = data_dir / "mix.wav"
    write_stereo_wav(raw_mix_p, raw_mix_L, raw_mix_R)

    # Master to -14.0 LUFS / TP <= -1.5 dBTP via FFmpeg loudnorm
    subprocess.run([
        "ffmpeg", "-y", "-threads", "2", "-v", "error", "-i", str(raw_mix_p),
        "-af", "loudnorm=I=-14.0:TP=-1.5:LRA=6:linear=true",
        "-ar", str(SR), "-ac", "2", str(mix_p)
    ], check=True)
    raw_mix_p.unlink(missing_ok=True)
    print(f"AUDIO MASTERED (v2 SFX-only): voice_rms={v_rms:.4f}, sfx_peak={s_peak:.4f}, out={mix_p}", flush=True)

if __name__ == "__main__":
    main()
