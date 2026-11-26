import json
import os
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
LOCKED_INSTRUCT = "Crisp, energetic, steady documentary storyteller, warm and clear at a brisk conversational pace"

SCRIPT_LINES = [
    {
        "id": 1, "beat": "hook", "act": "day",
        "min_wps": 3.45, "max_wps": 3.90, "gap_after": 0.08,
        "text": "They shaped a fifty-foot steel bullet train nose just like a kingfisher's beak."
    },
    {
        "id": 2, "beat": "chaos", "act": "day",
        "min_wps": 3.35, "max_wps": 3.80, "gap_after": 0.09,
        "text": "In the nineties, Japan's bullet trains blasted out of tunnels with a boom heard four hundred meters away."
    },
    {
        "id": 3, "beat": "mockery", "act": "day",
        "min_wps": 3.35, "max_wps": 3.80, "gap_after": 0.09,
        "text": "My windows rattle every hour! Either make these trains quieter, or slow them down!"
    },
    {
        "id": 4, "beat": "stakes", "act": "day",
        "min_wps": 3.30, "max_wps": 3.75, "gap_after": 0.10,
        "text": "Strict seventy-decibel noise laws trapped engineers—nobody knew how to stay fast and silent."
    },
    {
        "id": 5, "beat": "pivot", "act": "night",
        "min_wps": 3.25, "max_wps": 3.70, "gap_after": 0.10,
        "text": "You see, a blunt train inside a narrow tunnel acts like a giant plunger, compressing air until the exit explodes."
    },
    {
        "id": 6, "beat": "twist", "act": "day",
        "min_wps": 3.30, "max_wps": 3.75, "gap_after": 0.09,
        "text": "Then engineer Eiji Nakatsu, a keen birdwatcher, saw a kingfisher dive straight into water with zero splash."
    },
    {
        "id": 7, "beat": "payoff", "act": "golden",
        "min_wps": 3.35, "max_wps": 3.80, "gap_after": 0.08,
        "text": "Copying that tapered beak, the five-hundred series sliced through tunnel air silently—ten percent faster."
    },
    {
        "id": 8, "beat": "loop", "act": "golden",
        "min_wps": 3.35, "max_wps": 3.80, "gap_after": 0.00,
        "text": "While using fifteen percent less electricity every trip—that's why..."
    }
]

def to_48k(wav: np.ndarray, sr_in: int) -> np.ndarray:
    wav = np.asarray(wav, dtype=np.float32).reshape(-1)
    if sr_in == SR_OUT:
        return wav
    from math import gcd
    g = gcd(SR_OUT, sr_in)
    return resample_poly(wav, SR_OUT // g, sr_in // g).astype(np.float32)

def trim_silence(wav: np.ndarray, sr: int, thresh=0.008, pad_s=0.035) -> np.ndarray:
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
    factor = max(0.95, min(1.22, factor))
    if abs(factor - 1.0) < 0.005:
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

print("Loading Qwen3-TTS on CPU float32...")
tts = Qwen3TTSModel.from_pretrained(
    "Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice",
    device_map="cpu",
    dtype=torch.float32,
)
print("Loading faster-whisper small.en int8...")
whisper = WhisperModel("small.en", device="cpu", compute_type="int8")

segments = [np.zeros(int(0.055 * SR_OUT), dtype=np.float32)]
line_meta = []
cursor_s = 0.055

for idx, item in enumerate(SCRIPT_LINES):
    n_words = len(item["text"].replace("—", " ").split())
    best_wav = None
    for attempt in range(2):
        # Lock seed & instruct for consistent voice across all 8 lines!
        torch.manual_seed(42 + attempt)
        wavs, sr = tts.generate_custom_voice(
            text=item["text"],
            language="English",
            speaker=SPEAKER,
            instruct=LOCKED_INSTRUCT,
            max_new_tokens=1024,
        )
        y = trim_silence(to_48k(wavs[0], sr), SR_OUT, pad_s=0.035)
        y16 = resample_poly(y, 1, 3).astype(np.float32)
        segs_w, _ = whisper.transcribe(y16, word_timestamps=True)
        first_w = ""
        for sw in segs_w:
            if sw.words:
                first_w = sw.words[0].word.strip().lower().strip(".,!?\"'")
                break
        if attempt == 0 and first_w in ("oh", "uh", "um", "ah"):
            print(f"Line {item['id']} had hallucinated prefix '{first_w}', retrying...")
            continue
        best_wav = y
        break

    dur = len(best_wav) / SR_OUT
    wps = n_words / max(dur, 0.1)
    if wps < item["min_wps"]:
        best_wav = apply_atempo(best_wav, SR_OUT, item["min_wps"] / wps)
    elif wps > item["max_wps"]:
        best_wav = apply_atempo(best_wav, SR_OUT, item["max_wps"] / wps)

    dur_final = len(best_wav) / SR_OUT
    print(f"Line {item['id']} ({item['beat']}): {dur_final:.2f}s, {n_words/dur_final:.2f} wps")
    line_meta.append({
        "id": item["id"],
        "beat": item["beat"],
        "act": item["act"],
        "text": item["text"],
        "start": round(cursor_s, 4),
        "end": round(cursor_s + dur_final, 4),
        "wps": round(n_words / dur_final, 2),
    })
    segments.append(best_wav)
    cursor_s += dur_final
    if item["gap_after"] > 0:
        segments.append(np.zeros(int(item["gap_after"] * SR_OUT), dtype=np.float32))
        cursor_s += item["gap_after"]

segments.append(np.zeros(int(0.140 * SR_OUT), dtype=np.float32))
full_wav = np.concatenate(segments).astype(np.float32)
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

y16k = resample_poly(full_wav, 1, 3).astype(np.float32)
w_segs, _ = whisper.transcribe(y16k, word_timestamps=True)
words_out = []
for seg in w_segs:
    if not seg.words:
        continue
    for w in seg.words:
        wt = w.word.strip()
        if not wt:
            continue
        mid = 0.5 * (w.start + w.end)
        lid = 1
        for lm in line_meta:
            if lm["start"] - 0.05 <= mid <= lm["end"] + 0.05:
                lid = lm["id"]
                break
        words_out.append({
            "w": wt,
            "line": lid,
            "s": round(float(w.start), 3),
            "e": round(float(w.end), 3),
            "f": int(round(float(w.start) * FPS)),
        })

n_frames = int(np.ceil((len(full_wav) / SR_OUT) * FPS))
hop = SR_OUT // FPS
env = []
for f in range(n_frames):
    seg_f = full_wav[f * hop : (f + 1) * hop]
    r = float(np.sqrt(np.mean(seg_f ** 2))) if len(seg_f) > 0 else 0.0
    env.append(round(min(1.0, r * 4.5), 4))

with open("/kaggle/working/lines.json", "w") as f:
    json.dump(line_meta, f, indent=2)
with open("/kaggle/working/words.json", "w") as f:
    json.dump(words_out, f, indent=2)
with open("/kaggle/working/voice_env.json", "w") as f:
    json.dump(env, f)

print(f"DONE: {len(full_wav)/SR_OUT:.2f}s, {len(words_out)} words, {n_frames} frames")
