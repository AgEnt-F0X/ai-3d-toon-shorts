import json
import os
import re
import subprocess
import sys
import wave
import numpy as np

def pip_install(pkgs):
    subprocess.check_call([sys.executable, "-m", "pip", "install", "-q", *pkgs])

pip_install(["qwen-tts", "faster-whisper", "soundfile", "scipy"])

import torch
import soundfile as sf
from scipy.signal import resample_poly
from qwen_tts import Qwen3TTSModel
from faster_whisper import WhisperModel

SR_OUT = 48000
FPS = 30
SPEAKER = "Ryan"

# Clarified v2 Script (119 words, ~35s, 200ms after S1, sniff-free S5, clear S6-S7, <= 38.0s hard cap)
SCRIPT_LINES = [
    {
        "id": 1, "beat": "rooftop_hook", "act": "day",
        "target_wps": 3.60, "gap_after": 0.20,
        "instruct": "Upbeat, intrigued YouTube documentary storyteller hook with crisp punch on fake town on its roof—clean breath, no loud inhales",
        "spoken": "In nineteen forty-two, engineers hid a huge airplane factory by building a fake town on its roof.",
        "display": "In 1942, engineers hid a huge airplane factory by building a fake town on its roof."
    },
    {
        "id": 2, "beat": "hangar_scale", "act": "day",
        "target_wps": 3.55, "gap_after": 0.15,
        "instruct": "Crisp, steady documentary storyteller with lively energy and clear emphasis on target from above",
        "spoken": "Inside, thirty thousand workers built three hundred planes a month—an easy target from above.",
        "display": "Inside, 30,000 workers built 300 planes a month—an easy target from above."
    },
    {
        "id": 3, "beat": "hollywood_plan", "act": "golden",
        "target_wps": 3.55, "gap_after": 0.15,
        "instruct": "Lively upbeat documentary storyteller with bright curiosity on Hollywood set designers",
        "spoken": "So Hollywood set designers turned twenty-six acres of roof into a fake suburb.",
        "display": "So Hollywood set designers turned 26 acres of roof into a fake suburb."
    },
    {
        "id": 4, "beat": "wild_miniatures", "act": "day",
        "target_wps": 3.55, "gap_after": 0.16,
        "instruct": "Amused documentary storyteller listing wild weird props cleanly without rushing",
        "spoken": "They built canvas houses under six feet tall, feathered wire trees, and vents painted like hydrants.",
        "display": "They built canvas houses under 6 feet tall, feathered wire trees, and vents painted like hydrants."
    },
    {
        "id": 5, "beat": "two_layer_cutaway", "act": "day",
        "target_wps": 3.55, "gap_after": 0.17,
        "instruct": "Smooth continuous documentary storyteller with steady lively delivery and zero audible inhales or gasps",
        "spoken": "From high up it looked like parked cars and quiet lawns, while giant planes assembled right underneath.",
        "display": "From high up it looked like parked cars and quiet lawns, while giant planes assembled right underneath."
    },
    {
        "id": 6, "beat": "breaks_twist", "act": "day",
        "target_wps": 3.45, "gap_after": 0.16,
        "instruct": "Playful, amused documentary storyteller chuckling slightly on towering over tiny roofs",
        "spoken": "To fool spy planes, workers even walked the fake streets on break—towering over tiny roofs.",
        "display": "To fool spy planes, workers even walked the fake streets on break—towering over tiny roofs."
    },
    {
        "id": 7, "beat": "street_signs_stroll", "act": "golden",
        "target_wps": 3.45, "gap_after": 0.17,
        "instruct": "Warm amused documentary storyteller smiling through Synthetic Street and Burlap Boulevard",
        "spoken": "They even named the corners Synthetic Street and Burlap Boulevard.",
        "display": "They even named the corners Synthetic Street and Burlap Boulevard."
    },
    {
        "id": 8, "beat": "secret_finale", "act": "golden",
        "target_wps": 3.50, "gap_after": 0.00,
        "instruct": "Warm proud closing documentary storyteller finishing crisply and cleanly on three years",
        "spoken": "No bomber ever came—yet thirty thousand workers kept this rooftop town secret for three years.",
        "display": "No bomber ever came—yet 30,000 workers kept this rooftop town secret for 3 years."
    }
]

norm = lambda w: re.sub(r"[^a-z0-9]+", "", w.lower())

def tokenize_display(text: str):
    clean = text.replace("—", " ")
    return [t for t in clean.split() if t.strip()]

def to_48k(wav: np.ndarray, sr_in: int) -> np.ndarray:
    wav = np.asarray(wav, dtype=np.float32).reshape(-1)
    if sr_in == SR_OUT:
        return wav
    from math import gcd
    g = gcd(SR_OUT, sr_in)
    return resample_poly(wav, SR_OUT // g, sr_in // g).astype(np.float32)

def trim_silence(wav: np.ndarray, sr: int, thresh=0.009, pad_s=0.020) -> np.ndarray:
    idx = np.where(np.abs(wav) > thresh)[0]
    if len(idx) == 0:
        return wav
    pad = int(pad_s * sr)
    s = max(0, int(idx[0]) - pad)
    e = min(len(wav), int(idx[-1]) + pad)
    out = wav[s:e].copy()
    fade = min(int(0.015 * sr), len(out) // 4)
    if fade > 0:
        out[:fade] *= np.linspace(0, 1, fade, dtype=np.float32)
        out[-fade:] *= np.linspace(1, 0, fade, dtype=np.float32)
    return out

def apply_atempo(wav: np.ndarray, sr: int, factor: float) -> np.ndarray:
    factor = max(0.84, min(1.85, factor))
    if abs(factor - 1.0) < 0.012:
        return wav
    in_p = "/tmp/in_tempo.wav"
    out_p = "/tmp/out_tempo.wav"
    sf.write(in_p, wav, sr, subtype="PCM_16")
    subprocess.check_call([
        "ffmpeg", "-y", "-loglevel", "error", "-i", in_p,
        "-filter:a", f"atempo={factor:.4f}", out_p
    ])
    y, _ = sf.read(out_p, dtype="float32")
    return y.reshape(-1)

use_cuda = torch.cuda.is_available()
print(f"Loading Qwen3-TTS 1.7B-CustomVoice on {'cuda:0 float16' if use_cuda else 'cpu float32'}...")
tts = Qwen3TTSModel.from_pretrained(
    "Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice",
    device_map="cuda:0" if use_cuda else "cpu",
    dtype=torch.float16 if use_cuda else torch.float32,
)
print("Loading faster-whisper small.en int8...")
whisper = WhisperModel("small.en", device="cpu", compute_type="int8")

segments = [np.zeros(int(0.050 * SR_OUT), dtype=np.float32)]
line_meta = []
words_out = []
cursor_s = 0.050

for idx, item in enumerate(SCRIPT_LINES):
    disp_tokens = tokenize_display(item["display"])
    spoken_tokens = tokenize_display(item["spoken"])
    n_disp = len(disp_tokens)
    n_spok = len(spoken_tokens)
    best_wav = None
    best_heard = []

    for attempt in range(4):
        torch.manual_seed(305 + attempt * 11 + idx)
        wavs, sr = tts.generate_custom_voice(
            text=item["spoken"],
            language="English",
            speaker=SPEAKER,
            instruct=item["instruct"],
            max_new_tokens=1024,
        )
        y = trim_silence(to_48k(wavs[0], sr), SR_OUT, pad_s=0.020)
        dur_raw = max(len(y) / SR_OUT, 0.25)
        tempo = item["target_wps"] / (n_spok / dur_raw)
        y = apply_atempo(y, SR_OUT, tempo)

        y16 = resample_poly(y, 1, 3).astype(np.float32)
        segs_w, _ = whisper.transcribe(y16, word_timestamps=True)
        heard = [(w.word.strip(), float(w.start), float(w.end)) for sw in segs_w if sw.words for w in sw.words if w.word.strip()]
        best_wav, best_heard = y, heard

        heard_str = " ".join(h[0] for h in heard).lower()
        first_w = norm(heard[0][0]) if heard else ""
        # Check for leading filler or abnormal internal long silence gap (> 380ms gasp/sniff)
        max_gap = max([(heard[k+1][1] - heard[k][2]) for k in range(len(heard)-1)], default=0.0)
        if first_w in ("oh", "uh", "um", "ah") or len(heard) < max(2, n_spok - 3) or max_gap > 0.36:
            print(f"  [Retry {attempt+1}] L{item['id']} max_gap={max_gap:.2f}s heard: '{heard_str}'")
            continue
        break

    dur_final = len(best_wav) / SR_OUT
    line_start = cursor_s
    line_end = cursor_s + dur_final

    # Guarantee 100% of ground-truth display_tokens are timed smoothly across t_lo..t_hi!
    t_lo = line_start + (best_heard[0][1] if best_heard else 0.02)
    t_hi = line_start + (best_heard[-1][2] if best_heard else dur_final - 0.02)
    t_lo = max(line_start, min(t_lo, line_end - 0.1))
    t_hi = min(line_end, max(t_hi, t_lo + 0.2))
    weights = [max(2, len(norm(dt)) or len(dt)) for dt in disp_tokens]
    tot_w = sum(weights)
    w_cur = t_lo
    for wt_tok, wt_w in zip(disp_tokens, weights):
        dw = (t_hi - t_lo) * (wt_w / tot_w)
        ws = round(w_cur, 3)
        we = round(min(line_end, w_cur + dw * 0.96), 3)
        words_out.append({
            "w": wt_tok,
            "line": idx,
            "s": ws,
            "e": max(ws + 0.06, we),
            "f": int(round(ws * FPS)),
        })
        w_cur += dw

    print(f"L{item['id']} ({item['beat']}): {dur_final:.2f}s ({n_spok/dur_final:.2f} wps) | HEARD: {' '.join(h[0] for h in best_heard)}")
    line_meta.append({
        "id": item["id"],
        "beat": item["beat"],
        "act": item["act"],
        "text": item["display"],
        "start": round(line_start, 4),
        "end": round(line_end, 4),
        "wps": round(n_spok / dur_final, 2),
    })
    segments.append(best_wav)
    cursor_s += dur_final
    if item["gap_after"] > 0:
        segments.append(np.zeros(int(item["gap_after"] * SR_OUT), dtype=np.float32))
        cursor_s += item["gap_after"]

# 350 ms clean ending silence tail
segments.append(np.zeros(int(0.350 * SR_OUT), dtype=np.float32))
full_wav = np.concatenate(segments).astype(np.float32)

# Hard <= 38.0s safety cap
tot_sec = len(full_wav) / SR_OUT
if tot_sec > 38.0:
    sp = tot_sec / 37.0
    print(f"Applying strict cap speedup {sp:.4f}x ({tot_sec:.2f}s -> ~37.0s)")
    full_wav = apply_atempo(full_wav, SR_OUT, sp)
    for lm in line_meta:
        lm["start"] = round(lm["start"] / sp, 4)
        lm["end"] = round(lm["end"] / sp, 4)
    for w in words_out:
        w["s"] = round(w["s"] / sp, 3)
        w["e"] = round(w["e"] / sp, 3)
        w["f"] = int(round(w["s"] * FPS))

rms = float(np.sqrt(np.mean(full_wav ** 2) + 1e-12))
full_wav = full_wav * (0.125 / max(rms, 1e-5))
peak = float(np.max(np.abs(full_wav)))
if peak > 0.95:
    full_wav = full_wav * (0.95 / peak)

os.makedirs("/kaggle/working", exist_ok=True)
wav_path = "/kaggle/working/voice.wav"
pcm = (np.clip(full_wav, -1.0, 1.0) * 32767.0).astype(np.int16)
with wave.open(wav_path, "wb") as wf:
    wf.setnchannels(1)
    wf.setsampwidth(2)
    wf.setframerate(SR_OUT)
    wf.writeframes(pcm.tobytes())

n_frames = int(np.ceil((len(full_wav) / SR_OUT) * FPS))
hop = SR_OUT // FPS
env = []
for f in range(n_frames):
    seg_f = full_wav[f * hop : (f + 1) * hop]
    r = float(np.sqrt(np.mean(seg_f ** 2))) if len(seg_f) > 0 else 0.0
    env.append(round(min(1.0, r * 4.5), 4))

shots = []
cur = 0
for idx, lm in enumerate(line_meta):
    b = n_frames if idx == len(line_meta) - 1 else int(round(0.5 * (lm["end"] + line_meta[idx + 1]["start"]) * FPS))
    shots.append({"id": idx + 1, "a": cur, "b": b, "light": lm["act"], "note": lm["beat"]})
    cur = b

with open("/kaggle/working/lines.json", "w") as f:
    json.dump({"duration": round(len(full_wav)/SR_OUT, 4), "total_frames": n_frames, "fps": FPS, "lines": line_meta, "shots": shots}, f, indent=2)
with open("/kaggle/working/shots.json", "w") as f:
    json.dump(shots, f, indent=2)
with open("/kaggle/working/words.json", "w") as f:
    json.dump(words_out, f, indent=2)
with open("/kaggle/working/voice_env.json", "w") as f:
    json.dump(env, f)

print(f"DONE: {len(full_wav)/SR_OUT:.2f}s, {len(words_out)} words, {n_frames} frames")
