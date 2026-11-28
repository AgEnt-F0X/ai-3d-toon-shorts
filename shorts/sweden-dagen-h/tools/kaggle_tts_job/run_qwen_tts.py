import json
import os
import re
import subprocess
import sys
import wave
from difflib import SequenceMatcher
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

# Tightened 112-word v2 Script (~33s, 3.35-3.65 wps cohesive energy, zero tongue-twisters)
# spoken_text = clean spelled-out words for Qwen3-TTS; display_text = exact ground-truth captions!
SCRIPT_LINES = [
    {
        "id": 1, "beat": "stockholm_hook", "act": "day",
        "target_wps": 3.65, "gap_after": 0.14,
        "instruct": "Upbeat, energized YouTube documentary storyteller hook with crisp pitch rise on in one minute",
        "spoken": "In nineteen sixty-seven, Sweden forced the whole country to switch sides of the road in one minute.",
        "display": "In 1967, Sweden forced the whole country to switch sides of the road in one minute."
    },
    {
        "id": 2, "beat": "blind_pass_problem", "act": "day",
        "target_wps": 3.55, "gap_after": 0.15,
        "instruct": "Crisp, steady documentary storyteller with lively pace and slight tension on totally blind",
        "spoken": "They drove on the left, yet ninety percent of cars had steering wheels on the left—making every pass totally blind.",
        "display": "They drove on the left, yet 90% of cars had steering wheels on the left—making every pass totally blind."
    },
    {
        "id": 3, "beat": "referendum_shrug", "act": "golden",
        "target_wps": 3.45, "gap_after": 0.15,
        "instruct": "Amused deadpan documentary storyteller with dry comedic timing on shrugged and did it anyway",
        "spoken": "Eighty-three percent of voters said no. The government shrugged and did it anyway.",
        "display": "83% of voters said no. The government shrugged and did it anyway."
    },
    {
        "id": 4, "beat": "prep_blitz", "act": "day",
        "target_wps": 3.65, "gap_after": 0.16,
        "instruct": "Lively upbeat storyteller listing clear historical facts cleanly at a steady brisk pace",
        "spoken": "They printed warnings on milk bottles, played a hit radio song, and covered three hundred fifty thousand new signs in black bags.",
        "display": "They printed warnings on milk bottles, played a hit radio song, and covered 350,000 new signs in black bags."
    },
    {
        "id": 5, "beat": "dawn_freeze", "act": "night",
        "target_wps": 3.40, "gap_after": 0.15,
        "instruct": "Crisp dramatic documentary storyteller—steady volume and pace, never whispered",
        "spoken": "At four-fifty A.M., loudspeakers blared—and every car stopped dead.",
        "display": "At 4:50 A.M., loudspeakers blared—and every car stopped dead."
    },
    {
        "id": 6, "beat": "five_am_crossover", "act": "day",
        "target_wps": 3.55, "gap_after": 0.26,
        "instruct": "Clear upbeat storyteller building steady forward momentum without rushing",
        "spoken": "Workers ripped off the bags, drivers crept over to the right lane, and at five sharp, traffic rolled again.",
        "display": "Workers ripped off the bags, drivers crept over to the right lane, and at five sharp, traffic rolled again."
    },
    {
        "id": 7, "beat": "expectant_twist", "act": "day",
        "target_wps": 3.35, "gap_after": 0.15,
        "instruct": "Genuinely surprised playful storyteller asking a startled question then smiling warmly",
        "spoken": "Wait... didn't everyone crash? Actually, the opposite.",
        "display": "Wait... didn't everyone crash? Actually, the opposite."
    },
    {
        "id": 8, "beat": "terrified_finale", "act": "golden",
        "target_wps": 3.50, "gap_after": 0.00,
        "instruct": "Warm, amused, punchy closing documentary storyteller finishing crisply on speed",
        "spoken": "Monday's accidents dropped with zero fatal crashes—because everyone was too terrified to speed.",
        "display": "Monday's accidents dropped with zero fatal crashes—because everyone was too terrified to speed."
    }
]

norm = lambda w: re.sub(r"[^a-z0-9]+", "", w.lower())

def tokenize_display(text: str):
    # Split on whitespace and em-dash, keeping compounds (90%, 83%, 350,000, 4:50, A.M.,) atomic!
    clean = text.replace("—", " ")
    return [t for t in clean.split() if t.strip()]

def to_48k(wav: np.ndarray, sr_in: int) -> np.ndarray:
    wav = np.asarray(wav, dtype=np.float32).reshape(-1)
    if sr_in == SR_OUT:
        return wav
    from math import gcd
    g = gcd(SR_OUT, sr_in)
    return resample_poly(wav, SR_OUT // g, sr_in // g).astype(np.float32)

def trim_silence(wav: np.ndarray, sr: int, thresh=0.008, pad_s=0.025) -> np.ndarray:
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
    best_wav = None
    best_heard = []

    for attempt in range(3):
        torch.manual_seed(101 + attempt * 7 + idx)
        wavs, sr = tts.generate_custom_voice(
            text=item["spoken"],
            language="English",
            speaker=SPEAKER,
            instruct=item["instruct"],
            max_new_tokens=1024,
        )
        y = trim_silence(to_48k(wavs[0], sr), SR_OUT, pad_s=0.025)
        dur_raw = max(len(y) / SR_OUT, 0.25)
        # Auto-balance WPM smoothly toward target_wps so every beat sits in ~3.35-3.65 wps
        tempo = item["target_wps"] / (n_disp / dur_raw)
        y = apply_atempo(y, SR_OUT, tempo)

        y16 = resample_poly(y, 1, 3).astype(np.float32)
        segs_w, _ = whisper.transcribe(y16, word_timestamps=True)
        heard = [(w.word.strip(), float(w.start), float(w.end)) for sw in segs_w if sw.words for w in sw.words if w.word.strip()]
        best_wav, best_heard = y, heard

        heard_str = " ".join(h[0] for h in heard).lower()
        first_w = norm(heard[0][0]) if heard else ""
        if first_w in ("oh", "uh", "um", "ah") or len(heard) < max(2, len(spoken_tokens) - 3):
            print(f"  [Retry {attempt+1}] L{item['id']} heard: '{heard_str}'")
            continue
        break

    dur_final = len(best_wav) / SR_OUT
    line_start = cursor_s
    line_end = cursor_s + dur_final

    # Map Whisper word timing cleanly onto GROUND-TRUTH display_tokens!
    # Interpolate proportionally per ground-truth word inside line_start..line_end bounded by Whisper start/end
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
        we = round(min(line_end, w_cur + dw * 0.94), 3)
        words_out.append({
            "w": wt_tok,
            "line": idx,
            "s": ws,
            "e": max(ws + 0.04, we),
            "f": int(round(ws * FPS)),
        })
        w_cur += dw

    print(f"L{item['id']} ({item['beat']}): {dur_final:.2f}s ({n_disp/dur_final:.2f} wps) | HEARD: {' '.join(h[0] for h in best_heard)}")
    line_meta.append({
        "id": item["id"],
        "beat": item["beat"],
        "act": item["act"],
        "text": item["display"],
        "start": round(line_start, 4),
        "end": round(line_end, 4),
        "wps": round(n_disp / dur_final, 2),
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

n_frames = int(np.ceil((len(full_wav) / SR_OUT) * FPS))
hop = SR_OUT // FPS
env = []
for f in range(n_frames):
    seg_f = full_wav[f * hop : (f + 1) * hop]
    r = float(np.sqrt(np.mean(seg_f ** 2))) if len(seg_f) > 0 else 0.0
    env.append(round(min(1.0, r * 4.5), 4))

# Exact shot boundaries aligned cleanly between lines so captions NEVER bleed across shots!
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
