import json
import os
import subprocess
import wave
import numpy as np

SR = 48000

def read_wav(path):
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

def write_stereo_wav(path, L, R):
    stereo = np.stack([L, R], axis=1)
    pcm = (np.clip(stereo, -0.99, 0.99) * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())

def add_event(bufL, bufR, t_s, ev, pan=0.0, gain=1.0):
    i0 = int(round(t_s * SR))
    if i0 >= len(bufL):
        return
    n = min(len(ev), len(bufL) - i0)
    if n <= 0:
        return
    gL = gain * np.cos((pan + 1) * np.pi / 4)
    gR = gain * np.sin((pan + 1) * np.pi / 4)
    bufL[i0 : i0 + n] += ev[:n] * gL
    bufR[i0 : i0 + n] += ev[:n] * gR

def mk_whoosh(dur=0.65, f0=300, f1=1600):
    n = int(dur * SR)
    t = np.linspace(0, dur, n)
    rng = np.random.default_rng(1)
    noise = rng.normal(0, 1, n).astype(np.float32)
    # Smooth moving average low-pass + swept sine carrier
    env = np.sin(np.pi * t / dur) ** 1.6
    sweep = np.sin(2 * np.pi * np.cumsum(np.linspace(f0, f1, n)) / SR) * 0.25
    k = 12
    lp = np.convolve(noise, np.ones(k) / k, mode="same")
    return (lp * 0.55 + sweep) * env

def mk_boom(dur=0.55):
    n = int(dur * SR)
    t = np.linspace(0, dur, n)
    freq = 85 * np.exp(-t * 6.5) + 36
    sub = np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-t * 4.5)
    rng = np.random.default_rng(2)
    burst = rng.normal(0, 0.35, n) * np.exp(-t * 14.0)
    return (sub * 0.9 + burst).astype(np.float32)

def mk_clink(dur=0.14, freq=2650):
    n = int(dur * SR)
    t = np.linspace(0, dur, n)
    return (np.sin(2 * np.pi * freq * t) + 0.5 * np.sin(2 * np.pi * freq * 1.48 * t)) * np.exp(-t * 28.0)

def mk_beep(dur=0.12, freq=880):
    n = int(dur * SR)
    t = np.linspace(0, dur, n)
    env = np.minimum(1.0, t / 0.01) * np.minimum(1.0, (dur - t) / 0.015)
    return np.sin(2 * np.pi * freq * t) * env

def mk_droplet(dur=0.18):
    n = int(dur * SR)
    t = np.linspace(0, dur, n)
    freq = 780 + 620 * (t / dur)
    return np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-t * 20.0)

def mk_pad(dur, freqs=(130.81, 196.0, 261.63, 329.63)):
    n = int(dur * SR)
    t = np.linspace(0, dur, n)
    sig = np.zeros(n, dtype=np.float32)
    for f in freqs:
        sig += np.sin(2 * np.pi * f * t) * 0.25
    fade = min(int(0.45 * SR), n // 3)
    env = np.ones(n, dtype=np.float32)
    env[:fade] = np.linspace(0, 1, fade)
    env[-fade:] = np.linspace(1, 0, fade)
    return sig * env

def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    voice = read_wav(os.path.join(root, "data", "voice.wav"))
    lines = json.load(open(os.path.join(root, "data", "lines.json")))
    n = len(voice)
    dur = n / SR

    bedL = np.zeros(n, dtype=np.float32)
    bedR = np.zeros(n, dtype=np.float32)

    # Scene-matched micro-Foley per beat
    for l in lines:
        lid = l["id"]
        t0 = l["start"]
        t1 = l["end"]
        if lid == 1:
            add_event(bedL, bedR, t0 + 0.2, mk_whoosh(0.65, 280, 1400), pan=-0.2, gain=0.18)
        elif lid == 2:
            add_event(bedL, bedR, t0 + 1.8, mk_boom(0.60), pan=0.0, gain=0.45)
        elif lid == 3:
            for k in range(3):
                add_event(bedL, bedR, t0 + 0.35 + k * 0.42, mk_clink(0.14, 2400 + k * 220), pan=0.25, gain=0.16)
        elif lid == 4:
            add_event(bedL, bedR, t0 + 0.55, mk_beep(0.11, 880), pan=0.0, gain=0.14)
            add_event(bedL, bedR, t0 + 0.75, mk_beep(0.11, 880), pan=0.0, gain=0.14)
        elif lid == 5:
            # Soft atmospheric pad ONLY on Shot 5 ("You see,") and Shot 8
            pad_d = max(1.0, t1 - t0)
            add_event(bedL, bedR, t0, mk_pad(pad_d, (98.0, 146.83, 196.0)), pan=0.0, gain=0.045)
            add_event(bedL, bedR, t1 - 0.55, mk_boom(0.45), pan=0.15, gain=0.32)
        elif lid == 6:
            add_event(bedL, bedR, t1 - 0.95, mk_droplet(0.18), pan=0.3, gain=0.22)
        elif lid == 7:
            add_event(bedL, bedR, t0 + 0.4, mk_whoosh(0.75, 650, 2600), pan=-0.1, gain=0.15)
        elif lid == 8:
            pad_d = max(1.0, dur - t0)
            add_event(bedL, bedR, t0, mk_pad(pad_d, (130.81, 196.0, 261.63, 329.63)), pan=0.0, gain=0.055)
            add_event(bedL, bedR, max(0.0, dur - 0.35), mk_whoosh(0.28, 500, 2200), pan=0.0, gain=0.18)

    # Voice-ducked stereo mix (voice centered, bed ducked -10 LU under active voice)
    voice_env = np.abs(voice)
    win = int(0.08 * SR)
    smooth_env = np.convolve(voice_env, np.ones(win) / win, mode="same")
    duck = np.where(smooth_env > 0.015, 0.32, 1.0).astype(np.float32)

    mixL = voice * 0.707 + bedL * duck
    mixR = voice * 0.707 + bedR * duck

    raw_mix = os.path.join(root, "data", "mix_raw.wav")
    final_mix = os.path.join(root, "data", "mix.wav")
    write_stereo_wav(raw_mix, mixL, mixR)

    # Master to -14.0 LUFS / <= -1.2 dBTP using FFmpeg loudnorm (-threads 2)
    subprocess.check_call([
        "ffmpeg", "-y", "-loglevel", "error", "-threads", "2",
        "-i", raw_mix,
        "-af", "loudnorm=I=-14.0:TP=-1.2:LRA=7",
        "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le",
        final_mix,
    ])
    os.remove(raw_mix)
    print(f"Mastered mix.wav ({dur:.2f}s) -> -14.0 LUFS / -1.2 dBTP")

if __name__ == "__main__":
    main()
