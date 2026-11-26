"""Kaggle T4 GPU worker: Qwen3-TTS (Ryan) + self-healing WPS guard + faster-whisper alignment."""
import json, os, re, subprocess, sys, tempfile
import numpy as np

subprocess.check_call([sys.executable, "-m", "pip", "install", "-qU",
                       "qwen-tts", "soundfile", "scipy", "faster-whisper"])
import torch
import soundfile as sf
from scipy import signal
from faster_whisper import WhisperModel
from qwen_tts import Qwen3TTSModel

OUT_DIR = "/kaggle/working"
SR_TTS = 24000
SR_OUT = 48000
FPS = 30
LOCKED_SPEAKER = "Ryan"
LINES = [
    {
        "id": 1,
        "beat": "hook",
        "act": "day",
        "light": "day",
        "min_wps": 3.4,
        "max_wps": 3.65,
        "gap_after": 0.09,
        "gain_db": 0.4,
        "instruct": "Brisk, punchy, curious storytelling hook with crisp diction",
        "text": "They dumped ninety-six million black plastic balls straight into Los Angeles's drinking water."
    },
    {
        "id": 2,
        "beat": "chaos",
        "act": "day",
        "light": "day",
        "min_wps": 3.05,
        "max_wps": 3.25,
        "gap_after": 0.11,
        "gain_db": 0.0,
        "instruct": "Natural, lively documentary narrator at comfortable medium speed, clear articulation",
        "text": "When trucks started pouring them into the city reservoir, people thought engineers had lost their minds—turning drinking water into a ball pit."
    },
    {
        "id": 3,
        "beat": "mockery",
        "act": "day",
        "light": "day",
        "min_wps": 3.0,
        "max_wps": 3.25,
        "gap_after": 0.12,
        "gain_db": 0.3,
        "instruct": "Skeptical, slightly incredulous questioning tone at clear medium pace",
        "text": "\"Black plastic in California heat? Won't that cook the water and ruin the whole supply?\""
    },
    {
        "id": 4,
        "beat": "misdirect",
        "act": "day",
        "light": "day",
        "min_wps": 3.0,
        "max_wps": 3.2,
        "gap_after": 0.14,
        "gain_db": -0.2,
        "instruct": "Calm, conversational documentary pacing, steady and unhurried",
        "text": "Everyone assumed it was just a bizarre trick to stop drought water from evaporating away."
    },
    {
        "id": 5,
        "beat": "pivot",
        "act": "night",
        "light": "night",
        "min_wps": 2.75,
        "max_wps": 3.0,
        "gap_after": 0.12,
        "gain_db": -0.4,
        "instruct": "Lower pitch, slower, intimate conspiratorial reveal tone, crystal clear",
        "text": "You see, the real danger wasn't heat—it was sunlight. When strong sun hits natural bromide and chlorine, it creates bromate."
    },
    {
        "id": 6,
        "beat": "stakes",
        "act": "night",
        "light": "night",
        "min_wps": 2.8,
        "max_wps": 3.0,
        "gap_after": 0.12,
        "gain_db": 0.0,
        "instruct": "Measured, serious documentary tone at calm unhurried pace",
        "text": "That chemical is toxic, and building a giant roof over the whole lake would cost over three hundred million."
    },
    {
        "id": 7,
        "beat": "genius",
        "act": "golden",
        "light": "golden",
        "min_wps": 3.05,
        "max_wps": 3.25,
        "gap_after": 0.1,
        "gain_db": 0.5,
        "instruct": "Warm, appreciative storytelling tone, steady and crisp, never rushed",
        "text": "Instead, retired biologist Brian White suggested thirty-six-cent carbon-black balls—blocking ninety-five percent of sunlight while floating with the water."
    },
    {
        "id": 8,
        "beat": "loop",
        "act": "golden",
        "light": "golden",
        "min_wps": 3.1,
        "max_wps": 3.3,
        "gap_after": 0.04,
        "gain_db": 0.4,
        "instruct": "Upbeat, crisp closing cadence that lifts smoothly into the opening line",
        "text": "Saving three hundred million gallons a year and two hundred fifty million dollars—that's why..."
    }
]

torch.manual_seed(42)
torch.cuda.manual_seed_all(42)

model = Qwen3TTSModel.from_pretrained(
    "Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice", device_map="cuda:0", dtype=torch.float16)
whisper = WhisperModel("small.en", device="cpu", compute_type="int8")

def trim_silence(x, sr, thresh_db=-42.0):
    thresh = 10.0 ** (thresh_db / 20.0)
    idx = np.where(np.abs(x) > thresh)[0]
    if len(idx) == 0:
        return x
    pad = int(0.045 * sr)
    return x[max(0, idx[0] - pad): min(len(x), idx[-1] + pad)]

def adjust_tempo_clean(x, tempo):
    tempo = float(np.clip(tempo, 0.95, 1.05))
    if abs(tempo - 1.0) < 0.02:
        return x
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as fi, \
         tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as fo:
        ip, op = fi.name, fo.name
    try:
        sf.write(ip, x, SR_TTS, subtype="FLOAT")
        subprocess.check_call(["ffmpeg", "-y", "-loglevel", "error", "-i", ip,
                               "-filter:a", f"atempo={tempo:.4f}", "-ar", str(SR_TTS), "-ac", "1", op])
        y, _ = sf.read(op, dtype="float32")
        return np.asarray(y, dtype=np.float32)
    finally:
        for p in (ip, op):
            if os.path.exists(p):
                os.remove(p)

def synth_one(ln, seed):
    torch.manual_seed(seed)
    torch.cuda.manual_seed_all(seed)
    wavs, sr = model.generate_custom_voice(
        text=ln["text"], language="English", speaker=LOCKED_SPEAKER,
        instruct=ln["instruct"], max_new_tokens=1024)
    x = np.asarray(wavs[0], dtype=np.float32)
    if x.ndim > 1:
        x = x.mean(axis=1)
    if sr != SR_TTS:
        g = np.gcd(SR_TTS, sr)
        x = signal.resample_poly(x, SR_TTS // g, sr // g).astype(np.float32)
    return trim_silence(x, SR_TTS)

segments, timings = [], []
cursor = 0.0
for i, ln in enumerate(LINES):
    words = len(ln["text"].split())
    lo, hi = float(ln["min_wps"]), float(ln["max_wps"])
    target = 0.5 * (lo + hi)
    x = None
    for attempt in range(2):
        x = synth_one(ln, 42 + i * 7 + attempt * 100)
        tmp = os.path.join(OUT_DIR, f"_chk_{i}.wav")
        sf.write(tmp, x, SR_TTS, subtype="FLOAT")
        chk, cs = sf.read(tmp, dtype="float32")
        if cs != 16000:
            gg = np.gcd(16000, cs)
            chk16 = signal.resample_poly(chk, 16000 // gg, cs // gg).astype(np.float32)
        else:
            chk16 = chk
        segs, _ = whisper.transcribe(chk16, word_timestamps=False)
        heard = " ".join(s.text.strip() for s in segs).lower()
        first = ln["text"].strip('"').split()[0].lower().strip(".,!?\"'")
        if not (heard.startswith(("oh ", "oh,", "uh ", "um ")) and first not in ("oh", "uh", "um")):
            break
    dur = len(x) / SR_TTS
    wps = words / max(dur, 0.1)
    if wps < lo or wps > hi:
        x = adjust_tempo_clean(x, target / wps)
        x = trim_silence(x, SR_TTS)
        dur = len(x) / SR_TTS
        wps = words / max(dur, 0.1)
    rms = float(np.sqrt(np.mean(x ** 2) + 1e-9))
    gain_db = float(ln.get("gain_db", 0.0))
    x = np.clip(x * (0.14 / rms) * (10.0 ** (gain_db / 20.0)), -0.96, 0.96)
    start = cursor
    end = start + dur
    timings.append({
        "i": i, "id": ln["id"], "beat": ln["beat"], "act": ln["act"], "light": ln["act"],
        "emotion": ln["beat"], "speaker": LOCKED_SPEAKER, "instruct": ln["instruct"],
        "gain_db": gain_db, "text": ln["text"], "start": round(start, 3),
        "end": round(end, 3), "wps": round(wps, 2),
    })
    sf.write(os.path.join(OUT_DIR, f"line_{i:02d}.wav"), x, SR_TTS, subtype="FLOAT")
    segments.append(x)
    gap = float(ln.get("gap_after", 0.10)) if i < len(LINES) - 1 else 0.18  # 180ms tail
    if gap > 0:
        segments.append(np.zeros(int(gap * SR_TTS), dtype=np.float32))
    cursor = end + gap

y24 = np.concatenate(segments)
g = np.gcd(SR_TTS, SR_OUT)
y48 = signal.resample_poly(y24, SR_OUT // g, SR_TTS // g)
voice_path = os.path.join(OUT_DIR, "voice.wav")
sf.write(voice_path, np.clip(y48, -1, 1), SR_OUT, subtype="PCM_16")

vy, vs = sf.read(voice_path, dtype="float32")
if vs != 16000:
    gg = np.gcd(16000, vs)
    vy16 = signal.resample_poly(vy, 16000 // gg, vs // gg).astype(np.float32)
else:
    vy16 = vy
wsegs, _ = whisper.transcribe(vy16, word_timestamps=True, vad_filter=False)
words_out = []
for seg in wsegs:
    for w in (seg.words or []):
        wd = re.sub(r"[^A-Za-z0-9'-]", "", w.word.strip())
        if not wd:
            continue
        mid = 0.5 * (float(w.start) + float(w.end))
        li = next((k for k, t in enumerate(timings) if t["start"] <= mid <= t["end"]), 0)
        words_out.append({"w": wd, "line": li, "s": round(float(w.start), 3),
                          "e": round(float(w.end), 3), "f": int(round(float(w.start) * FPS))})
words_out.sort(key=lambda x: (x["line"], x["s"]))

nframes = int(round((len(y48) / SR_OUT) * FPS))
hop = SR_OUT // FPS
env = [round(min(1.0, float(np.sqrt(np.mean(y48[f*hop:(f+1)*hop] ** 2))) * 5.0), 4)
       if len(y48[f*hop:(f+1)*hop]) else 0.0 for f in range(nframes)]

dur = len(y48) / SR_OUT
meta = {
    "duration": round(dur, 4), "total_frames": nframes, "fps": FPS, "loop": True,
    "speaker": LOCKED_SPEAKER, "wps": round(sum(len(l["text"].split()) for l in LINES) / dur, 2),
    "first_word_s": round(words_out[0]["s"], 3) if words_out else 0.02,
    "max_interline_gap_ms": round(max(float(l["gap_after"]) for l in LINES[:-1]) * 1000, 1),
    "lines": timings,
}
with open(os.path.join(OUT_DIR, "lines.json"), "w", encoding="utf-8") as f:
    json.dump(meta, f, indent=2, ensure_ascii=False)
with open(os.path.join(OUT_DIR, "words.json"), "w", encoding="utf-8") as f:
    json.dump(words_out, f, indent=2, ensure_ascii=False)
with open(os.path.join(OUT_DIR, "voice_env.json"), "w", encoding="utf-8") as f:
    json.dump(env, f)
with open(os.path.join(OUT_DIR, "words.txt"), "w", encoding="utf-8") as f:
    f.write("\n".join(w["w"] for w in words_out) + "\n")
print(f"DONE: {len(LINES)} lines, {len(words_out)} words, total={dur:.2f}s", flush=True)
for t in timings:
    print(f"L{t['id']} {t['beat']}: {t['end']-t['start']:.2f}s | {t['wps']} wps", flush=True)
