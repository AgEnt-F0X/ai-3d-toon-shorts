"""Kaggle T4 GPU Worker: Locked-Speaker Qwen3-TTS + Pause Compression + WSOLA Pacing + Whisper Alignment.
Fixes & Optimizations:
  - Forces float16 on Kaggle T4 (no bfloat16/flash-attn).
  - Passes 16kHz float32 numpy array directly to faster-whisper (bypasses PyAV av.open metadata_errors bug).
  - Compresses internal silent pauses >140ms down to 75ms (eliminates dead air >250ms).
  - Uses pitch-preserving WSOLA time-scale compression if needed to hit exact RickClips ~41-43s pace (~3.65 w/s).
  - Outputs exact engine contracts: voice.wav (48kHz), lines.json, words.json, voice_env.json, words.txt.
"""
import json
import os
import re
import subprocess
import sys
from difflib import SequenceMatcher
from math import gcd

import numpy as np

# Install dependencies cleanly on Kaggle T4
subprocess.check_call([
    sys.executable, "-m", "pip", "install", "-q",
    "qwen-tts", "soundfile", "faster-whisper"
])

import torch
import soundfile as sf
from scipy import signal
from faster_whisper import WhisperModel
from qwen_tts import Qwen3TTSModel

OUT_DIR = "/kaggle/working"
SR_TTS = 24000
SR_OUT = 48000
FPS = 30
TARGET_DURATION_SEC = 42.0  # Target RickClips duration (38-45s window, ~3.66 wps)
GAP_SEC = 0.14              # v3: lines 5-8 keep v2 gap; lines 1-4 use 0.07s
FAST_GAP_SEC = 0.07
PRESERVED_FROM = 4          # v3: reuse exact v2 WAVs for line indices 4..7
LOCKED_SPEAKER = "Ryan"     # Single locked English narrator across ALL lines

LINES = [
    {
        "id": 1,
        "beat": "hook",
        "light": "day",
        "emotion": "urgent_hook",
        "gain_db": 0.6,
        "instruct": "Brisk, punchy, energetic storytelling hook, crisp diction, zero slow pauses",
        "text": "He showed up late to class—and accidentally solved two unsolvable math problems.",
    },
    {
        "id": 2,
        "beat": "setting",
        "light": "day",
        "emotion": "rising_tension",
        "gain_db": 0.0,
        "instruct": "Lively, brisk documentary narrator, smooth flowing pace without mid-sentence pauses",
        "text": "In 1939, UC Berkeley student George Dantzig copies two equations off the chalkboard, thinking they are homework.",
    },
    {
        "id": 3,
        "beat": "struggle",
        "light": "day",
        "emotion": "rising_tension",
        "gain_db": 0.2,
        "instruct": "Engaging, brisk storytelling cadence, mild tension, keep moving smoothly",
        "text": "They feel unusually hard, so he struggles for days before dropping his pages on Professor Neyman’s messy desk.",
    },
    {
        "id": 4,
        "beat": "wait",
        "light": "day",
        "emotion": "ultimatum_sly",
        "gain_db": -0.2,
        "instruct": "Crisp, steady suspenseful pace with only a brief beat before eight a.m.",
        "text": "Six weeks pass with silence—until eight a.m. on a quiet Sunday morning.",
    },
    {
        "id": 5,
        "beat": "bang",
        "light": "day",
        "emotion": "character_shout",
        "gain_db": 0.9,
        "instruct": "Lively, amazed storytelling tone, clearly articulated at medium-brisk speed, never rushed",
        "text": "Professor Neyman pounds on George’s front door, waving an introduction ready to publish his paper immediately.",
    },
    {
        "id": 6,
        "beat": "pivot",
        "light": "night",
        "emotion": "intimate_reveal",
        "gain_db": -0.4,
        "instruct": "Lower pitch, slower, intimate conspiratorial reveal tone, crystal clear",
        "text": "You see, those chalkboard problems weren’t homework—they were two famous open theorems nobody had ever proved.",
    },
    {
        "id": 7,
        "beat": "payoff",
        "light": "golden",
        "emotion": "mock_triumph",
        "gain_db": 0.6,
        "instruct": "Warm, appreciative, triumphant documentary narrator, steady and clear",
        "text": "Because George never knew they were impossible, he didn’t quit—and Neyman accepted both as his PhD thesis.",
    },
    {
        "id": 8,
        "beat": "loop",
        "light": "golden",
        "emotion": "loop_connector",
        "gain_db": 0.5,
        "instruct": "Warm, clean closing cadence at steady medium pace that leads smoothly into the hook",
        "text": "Launching a math legend's career, all because...",
    },
]


def norm(w: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", w.lower())


def trim_silence(x: np.ndarray, sr: int, thresh_db: float = -36.0) -> np.ndarray:
    thresh = 10.0 ** (thresh_db / 20.0) * (np.max(np.abs(x)) + 1e-9)
    idx = np.where(np.abs(x) > thresh)[0]
    if len(idx) == 0:
        return x
    pad_a = int(0.008 * sr)
    pad_b = int(0.015 * sr)
    return x[max(0, idx[0] - pad_a): min(len(x), idx[-1] + pad_b)]


def compress_internal_pauses(x: np.ndarray, sr: int, max_pause_s: float = 0.14, target_pause_s: float = 0.07) -> np.ndarray:
    """Shortens internal pauses > max_pause_s down to target_pause_s with smooth 12ms crossfades."""
    hop = int(0.010 * sr)  # 10ms frames
    n_frames = len(x) // hop
    if n_frames < 10:
        return x
    rms = np.array([np.sqrt(np.mean(x[k * hop: (k + 1) * hop] ** 2)) for k in range(n_frames)])
    thr = 0.035 * (np.percentile(rms, 95) + 1e-9)
    silent = rms < thr

    min_frames = int(round(max_pause_s / 0.010))
    keep_frames = int(round(target_pause_s / 0.010))
    xfade = int(0.012 * sr)

    out_chunks = []
    i = 0
    cursor_samp = 0
    while i < n_frames:
        if silent[i]:
            j = i
            while j < n_frames and silent[j]:
                j += 1
            if (j - i) > min_frames and i > 0 and j < n_frames:
                # Keep half of target pause on left, half on right, crossfade cleanly
                left_end = (i + keep_frames // 2) * hop
                right_start = (j - (keep_frames - keep_frames // 2)) * hop
                if left_end > cursor_samp and right_start > left_end:
                    seg = x[cursor_samp: min(len(x), left_end + xfade)]
                    out_chunks.append(seg)
                    cursor_samp = max(0, right_start - xfade)
            i = j
        else:
            i += 1
    out_chunks.append(x[cursor_samp:])
    if len(out_chunks) == 1:
        return out_chunks[0]

    # Overlap-add crossfades at cuts
    res = out_chunks[0].copy()
    for seg in out_chunks[1:]:
        n_xf = min(xfade * 2, len(res), len(seg))
        if n_xf > 8:
            fade_out = np.cos(np.linspace(0, np.pi / 2, n_xf)) ** 2
            fade_in = 1.0 - fade_out
            res[-n_xf:] = res[-n_xf:] * fade_out + seg[:n_xf] * fade_in
            res = np.concatenate([res, seg[n_xf:]])
        else:
            res = np.concatenate([res, seg])
    return res


def wsola_timescale(x: np.ndarray, sr: int, rate: float) -> np.ndarray:
    """Pitch-preserving WSOLA time-scale modification (rate > 1.0 speeds up cleanly)."""
    if abs(rate - 1.0) < 0.02 or len(x) < sr // 4:
        return x
    win = 576  # ~24ms @ 24kHz
    hs = 192   # 8ms synthesis hop
    ha = int(round(hs * rate))
    delta = 96
    w = np.hanning(win)

    n_in = len(x)
    max_frames = max(1, (n_in - win - delta) // ha)
    out_len = max_frames * hs + win
    y = np.zeros(out_len, dtype=np.float64)
    norm_buf = np.zeros(out_len, dtype=np.float64)

    # First frame verbatim
    y[:win] += x[:win] * w
    norm_buf[:win] += w

    for m in range(1, max_frames):
        in_nom = m * ha
        out_pos = m * hs
        # Match overlap tail of output against search region around in_nom
        lo = max(0, in_nom - delta)
        hi = min(n_in - win, in_nom + delta)
        best_pos = in_nom
        if hi > lo:
            ref = y[out_pos: out_pos + hs]
            ref_norm = np.sqrt(np.sum(ref ** 2)) + 1e-9
            best_score = -1e9
            for cand in range(lo, hi + 1, 4):
                sl = x[cand: cand + hs]
                score = float(np.dot(ref, sl)) / (ref_norm * (np.sqrt(np.sum(sl ** 2)) + 1e-9))
                if score > best_score:
                    best_score = score
                    best_pos = cand
        y[out_pos: out_pos + win] += x[best_pos: best_pos + win] * w
        norm_buf[out_pos: out_pos + win] += w

    valid = norm_buf > 1e-6
    y[valid] /= norm_buf[valid]
    end_idx = (max_frames - 1) * hs + win
    return y[:end_idx]


def align_words(script_words, heard, t0: float, t1: float):
    a = [norm(w) for w in script_words]
    b = [norm(h[0]) for h in heard]
    times = [None] * len(a)
    for blk in SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            times[blk.a + k] = (heard[blk.b + k][1], heard[blk.b + k][2])
    i = 0
    while i < len(a):
        if times[i] is not None:
            i += 1
            continue
        j = i
        while j < len(a) and times[j] is None:
            j += 1
        lo = times[i - 1][1] if i > 0 else t0
        hi = times[j][0] if j < len(a) else t1
        if hi <= lo:
            hi = lo + 0.05 * (j - i)
        lengths = [max(1, len(a[k])) for k in range(i, j)]
        tot = sum(lengths)
        c = lo
        for k, ln_len in zip(range(i, j), lengths):
            d = (hi - lo) * ln_len / tot
            times[k] = (c, c + d * 0.92)
            c += d
        i = j
    return times


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    has_cuda = torch.cuda.is_available()
    torch.manual_seed(42)
    if has_cuda:
        torch.cuda.manual_seed_all(42)

    dev_map = "cuda:0" if has_cuda else "cpu"
    tts_dtype = torch.float16 if has_cuda else torch.float32
    print(f"Loading Qwen3-TTS-12Hz-1.7B-CustomVoice (device={dev_map}, dtype={tts_dtype})...", flush=True)
    model = Qwen3TTSModel.from_pretrained(
        "Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice",
        device_map=dev_map,
        dtype=tts_dtype,
    )

    job_dir = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else os.getcwd()
    raw_clips = []
    for i, ln in enumerate(LINES):
        if i >= PRESERVED_FROM:
            keep = None
            for d in (job_dir, os.getcwd(), "/kaggle/working", "/kaggle/src"):
                cand = os.path.join(d, f"line_{i:02d}.wav")
                if os.path.exists(cand):
                    keep = cand
                    break
            if keep is None:
                raise RuntimeError(f"Missing preserved v2 WAV for line {i}")
            x, sr = sf.read(keep)
            x = np.asarray(x, dtype=np.float64)
            if x.ndim > 1:
                x = x.mean(axis=1)
            if sr != SR_TTS:
                g = gcd(SR_TTS, sr)
                x = signal.resample_poly(x, SR_TTS // g, sr // g)
            print(f"L{i+1:02d} kept exact v2 WAV ({len(x) / SR_TTS:.2f}s)", flush=True)
            raw_clips.append(x)
            continue
        torch.manual_seed(42 + i)
        if has_cuda:
            torch.manual_seed_all(42 + i)
        wavs, sr = model.generate_custom_voice(
            text=ln["text"],
            language="English",
            speaker=LOCKED_SPEAKER,
            instruct=ln["instruct"],
            max_new_tokens=1024,
        )
        x = np.asarray(wavs[0], dtype=np.float64)
        if x.ndim > 1:
            x = x.mean(axis=1)
        if sr != SR_TTS:
            g = gcd(SR_TTS, sr)
            x = signal.resample_poly(x, SR_TTS // g, sr // g)
        x = trim_silence(x, SR_TTS, thresh_db=-36.0)
        x = compress_internal_pauses(x, SR_TTS, max_pause_s=0.22, target_pause_s=0.12)
        wps_line = len(ln["text"].split()) / max(len(x) / SR_TTS, 0.1)
        target_wps = (3.55, 3.35, 3.30, 3.25)[min(i, 3)]
        if wps_line < target_wps:
            ratio = float(np.clip(target_wps / wps_line, 1.0, 1.18))
            print(f"L{i+1:02d} {wps_line:.2f}wps -> WSOLA {ratio:.3f}x", flush=True)
            x = wsola_timescale(x, SR_TTS, ratio)
            wps_line = len(ln["text"].split()) / max(len(x) / SR_TTS, 0.1)
        raw_clips.append(x)

    # v3: lines 1-4 pre-paced above; lines 5-8 are exact v2 WAVs. No global time-stretch.
    lead_s = 0.02
    gap_s = GAP_SEC
    outro_s = 0.12
    raw_speech_s = sum(len(c) / SR_TTS for c in raw_clips)
    print(f"Assembling {raw_speech_s:.2f}s speech (v3 preserved tail + brisk head)", flush=True)

    chunks = [np.zeros(int(round(lead_s * SR_TTS)), dtype=np.float64)]
    cursor_s = lead_s
    line_timings = []

    for i, (ln, x_raw) in enumerate(zip(LINES, raw_clips)):
        x = x_raw
        x = trim_silence(x, SR_TTS, thresh_db=-38.0)

        rms = float(np.sqrt(np.mean(x ** 2) + 1e-9))
        gain_db = float(ln.get("gain_db", 0.0))
        x = x * (0.16 / rms) * (10.0 ** (gain_db / 20.0))
        x = np.clip(x, -0.96, 0.96)

        start_s = cursor_s
        dur_s = len(x) / SR_TTS
        end_s = start_s + dur_s

        sf.write(os.path.join(OUT_DIR, f"line_{i:02d}.wav"), x.astype(np.float32), SR_TTS)
        line_timings.append({
            "i": i,
            "id": ln["id"],
            "beat": ln["beat"],
            "light": ln["light"],
            "emotion": ln["emotion"],
            "speaker": LOCKED_SPEAKER,
            "instruct": ln["instruct"],
            "gain_db": gain_db,
            "text": ln["text"],
            "start": round(start_s, 3),
            "end": round(end_s, 3),
        })
        print(f"L{i+1:02d} [{start_s:5.2f}s->{end_s:5.2f}s] ({dur_s:.2f}s) | {ln['text']}", flush=True)

        chunks.append(x)
        if i < len(LINES) - 1:
            this_gap = FAST_GAP_SEC if i < PRESERVED_FROM - 1 else gap_s
            gap = np.zeros(int(round(this_gap * SR_TTS)), dtype=np.float64)
            chunks.append(gap)
            cursor_s = end_s + this_gap
        else:
            cursor_s = end_s

    chunks.append(np.zeros(int(round(outro_s * SR_TTS)), dtype=np.float64))
    y24 = np.concatenate(chunks)

    total_frames = int(round((len(y24) / SR_TTS) * FPS))
    exact_dur = total_frames / float(FPS)
    target_n48 = int(round(exact_dur * SR_OUT))

    # Resample 24kHz -> 48kHz, highpass 80Hz, normalize cleanly
    y48 = signal.resample_poly(y24, 2, 1)
    y48 = y48[:target_n48] if len(y48) >= target_n48 else np.pad(y48, (0, target_n48 - len(y48)))
    sos = signal.butter(1, 80, btype="highpass", fs=SR_OUT, output="sos")
    y48 = signal.sosfilt(sos, y48)
    y48 = y48 / (np.max(np.abs(y48)) + 1e-9) * 0.88

    voice_path = os.path.join(OUT_DIR, "voice.wav")
    sf.write(voice_path, y48.astype(np.float32), SR_OUT, subtype="PCM_16")

    # 30fps normalized amplitude envelope (flat number[] contract for renderer.ts)
    spf = SR_OUT // FPS
    env30 = [float(np.sqrt(np.mean(y48[fi * spf: min(len(y48), (fi + 1) * spf)] ** 2))) for fi in range(total_frames)]
    env_arr = np.array(env30)
    p92 = float(np.percentile(env_arr[env_arr > 0.01], 92)) if np.any(env_arr > 0.01) else 1.0
    env_norm = [round(float(np.clip(v / max(p92, 1e-6), 0.0, 1.0)), 3) for v in env_arr]
    with open(os.path.join(OUT_DIR, "voice_env.json"), "w", encoding="utf-8") as f:
        json.dump(env_norm[1:] + [0.0], f)

    # Word-level timestamp alignment on Kaggle (pass 16kHz numpy array directly — avoids PyAV bug)
    w_dev = "cuda" if has_cuda else "cpu"
    w_comp = "float16" if has_cuda else "int8"
    print(f"Running faster-whisper small.en alignment ({w_dev}, {w_comp})...", flush=True)
    y16k = signal.resample_poly(y48, 1, 3).astype(np.float32)
    wm = WhisperModel("small.en", device=w_dev, compute_type=w_comp)
    segs, _ = wm.transcribe(y16k, word_timestamps=True, vad_filter=False)
    heard = [(w.word.strip(), float(w.start), float(w.end)) for s in segs if s.words for w in s.words]

    # Split em-dashes cleanly for punchy 1-2 word captions while preserving punctuation
    toks = []
    for i, ln in enumerate(LINES):
        clean_txt = ln["text"].replace("—", " ")
        for w in clean_txt.split():
            if norm(w):
                toks.append((w, i))

    times = align_words([w for w, _ in toks], heard, 0.0, exact_dur)
    words = []
    for (w, li), (ws, we) in zip(toks, times):
        lo, hi = line_timings[li]["start"], line_timings[li]["end"]
        s_cl = round(min(max(ws, lo), hi), 3)
        e_cl = round(min(max(we, s_cl + 0.04), hi), 3)
        words.append({
            "w": w,
            "line": li,
            "s": s_cl,
            "e": e_cl,
            "f": int(round(s_cl * FPS)),
        })

    # Silence/gap audit
    max_gap_ms = 0.0
    for k in range(len(line_timings) - 1):
        g_ms = (line_timings[k + 1]["start"] - line_timings[k]["end"]) * 1000.0
        if g_ms > max_gap_ms:
            max_gap_ms = g_ms

    meta_lines = {
        "duration": round(exact_dur, 4),
        "total_frames": total_frames,
        "fps": FPS,
        "loop": True,
        "speaker": LOCKED_SPEAKER,
        "wsola_rate": round(wsola_rate, 3),
        "wps": round(len(words) / exact_dur, 2),
        "first_word_s": words[0]["s"] if words else None,
        "max_interline_gap_ms": round(max_gap_ms, 1),
        "lines": line_timings,
    }
    with open(os.path.join(OUT_DIR, "lines.json"), "w", encoding="utf-8") as f:
        json.dump(meta_lines, f, indent=2)
    with open(os.path.join(OUT_DIR, "words.json"), "w", encoding="utf-8") as f:
        json.dump(words, f, indent=2)
    with open(os.path.join(OUT_DIR, "words.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(f"f{w['f']:04d}  {w['s']:6.2f}-{w['e']:6.2f}s  L{w['line']+1}  {w['w']}" for w in words))

    print(
        f"DONE: speaker={LOCKED_SPEAKER} | lines={len(LINES)} | words={len(words)} "
        f"| whisper_heard={len(heard)} | duration={exact_dur:.2f}s ({total_frames}f) "
        f"| first_word={meta_lines['first_word_s']}s | wps={meta_lines['wps']} | max_gap={max_gap_ms:.1f}ms",
        flush=True,
    )


if __name__ == "__main__":
    main()
