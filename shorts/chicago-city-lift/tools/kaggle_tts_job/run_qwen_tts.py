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

SCRIPT_LINES = [
    {
        "id": 1, "beat": "hotel_rising_hook", "act": "day",
        "min_wps": 3.55, "max_wps": 3.95, "gap_after": 0.14,
        "instruct": "Crisp, energetic, upbeat intrigued documentary storyteller hook at a brisk conversational pace",
        "text": "In 1861, workers lifted a six-story brick hotel six feet into the air—while guests kept eating inside."
    },
    {
        "id": 2, "beat": "swampy_mud_crisis", "act": "night",
        "min_wps": 3.55, "max_wps": 3.95, "gap_after": 0.16,
        "instruct": "Crisp, energetic, steady documentary storyteller, brisk matter-of-fact setup with serious drop at the end",
        "text": "Early Chicago sat on swampy clay. Streets turned into boot-swallowing mud, sewage couldn't drain, and cholera killed six percent of residents."
    },
    {
        "id": 3, "beat": "engineer_pitch", "act": "golden",
        "min_wps": 3.45, "max_wps": 3.90, "gap_after": 0.16,
        "instruct": "Crisp, energetic documentary storyteller with curious rising energy and enthusiastic punch on the fix",
        "text": "So the chief engineer pitched a wild fix: lay sewer pipes on top of the streets, bury them—and jack up the entire city."
    },
    {
        "id": 4, "beat": "block_jackscrews", "act": "day",
        "min_wps": 3.35, "max_wps": 3.80, "gap_after": 0.14,
        "instruct": "Crisp, awestruck documentary storyteller giving clear weight to big numbers",
        "text": "In 1860, six hundred men crawled under a thirty-five-thousand-ton city block with six thousand giant jackscrews."
    },
    {
        "id": 5, "beat": "whistle_turn_sync", "act": "day",
        "min_wps": 3.45, "max_wps": 3.85, "gap_after": 0.16,
        "instruct": "Crisp, rhythmic, deliberate documentary storyteller synced to steady teamwork",
        "text": "On every whistle blow, each man gave his screw one tiny turn together—raising the whole block nearly five feet in five days."
    },
    {
        "id": 6, "beat": "hotel_tea_sipping", "act": "golden",
        "min_wps": 3.45, "max_wps": 3.85, "gap_after": 0.26,
        "instruct": "Playful, lighthearted documentary storyteller with warm comedic contrast",
        "text": "Next came the six-story hotel. Five hundred men lifted it six feet while guests kept sipping tea."
    },
    {
        "id": 7, "beat": "baffled_checkout", "act": "day",
        "min_wps": 3.35, "max_wps": 3.80, "gap_after": 0.16,
        "instruct": "Confused, genuinely baffled guest asking a funny question with rising inflection",
        "text": "Wait... weren't these windows at eye level yesterday? Why do the front steps keep growing?"
    },
    {
        "id": 8, "beat": "elevated_finale", "act": "golden",
        "min_wps": 3.30, "max_wps": 3.75, "gap_after": 0.00,
        "instruct": "Warm, amazed, punchy closing documentary storyteller finishing cleanly",
        "text": "Not one window cracked—and Chicago literally lifted itself out of the mud."
    }
]

def to_48k(wav: np.ndarray, sr_in: int) -> np.ndarray:
    wav = np.asarray(wav, dtype=np.float32).reshape(-1)
    if sr_in == SR_OUT:
        return wav
    from math import gcd
    g = gcd(SR_OUT, sr_in)
    return resample_poly(wav, SR_OUT // g, sr_in // g).astype(np.float32)

def trim_silence(wav: np.ndarray, sr: int, thresh=0.008, pad_s=0.032) -> np.ndarray:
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
    factor = max(0.92, min(1.24, factor))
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
cursor_s = 0.050

for idx, item in enumerate(SCRIPT_LINES):
    n_words = len(item["text"].replace("—", " ").split())
    best_wav = None
    for attempt in range(2):
        torch.manual_seed(42 + attempt)
        wavs, sr = tts.generate_custom_voice(
            text=item["text"],
            language="English",
            speaker=SPEAKER,
            instruct=item["instruct"],
            max_new_tokens=1024,
        )
        y = trim_silence(to_48k(wavs[0], sr), SR_OUT, pad_s=0.032)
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

# 350 ms clean ending silence tail
segments.append(np.zeros(int(0.350 * SR_OUT), dtype=np.float32))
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
            "line": lid - 1,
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
