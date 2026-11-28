"""Kaggle T4: Qwen3-TTS CustomVoice Ryan, 8 lines, clean prepad/tail + whisper alignment."""
import json, os, subprocess, sys, tempfile
import numpy as np
subprocess.check_call([sys.executable, "-m", "pip", "install", "-qU", "qwen-tts", "soundfile", "faster-whisper", "scipy"])
import torch, soundfile as sf
from scipy import signal
from faster_whisper import WhisperModel
from qwen_tts import Qwen3TTSModel

OUT = "/kaggle/working"
SR = 24000
FPS = 30
LINES = [
    {
        "id": 1,
        "beat": "01_hook",
        "light": "day",
        "emotion": "01_hook",
        "speaker": "Aiden",
        "min_wps": 3.45,
        "max_wps": 3.75,
        "gap_after": 0.18,
        "gain_db": 0.2,
        "instruct": "Bright, crisp documentary storyteller, clear diction, lively comedic timing, never rushed",
        "text": "In Osaka, Japan, a real highway drives straight through the middle of a sixteen-story office building."
    },
    {
        "id": 2,
        "beat": "02_conflict",
        "light": "day",
        "emotion": "02_conflict",
        "speaker": "Aiden",
        "min_wps": 3.4,
        "max_wps": 3.6999999999999997,
        "gap_after": 0.16,
        "gain_db": 0.0,
        "instruct": "Bright, crisp documentary storyteller, clear diction, lively comedic timing, never rushed",
        "text": "In 1983, the city planned an expressway over a private lot—but the owners refused to sell."
    },
    {
        "id": 3,
        "beat": "03_compromise",
        "light": "day",
        "emotion": "03_compromise",
        "speaker": "Aiden",
        "min_wps": 3.4,
        "max_wps": 3.6999999999999997,
        "gap_after": 0.16,
        "gain_db": 0.0,
        "instruct": "Bright, crisp documentary storyteller, clear diction, lively comedic timing, never rushed",
        "text": "After five years of deadlock, lawmakers changed the rules so both could share the same space."
    },
    {
        "id": 4,
        "beat": "04_cutaway",
        "light": "day",
        "emotion": "04_cutaway",
        "speaker": "Aiden",
        "min_wps": 3.35,
        "max_wps": 3.65,
        "gap_after": 0.17,
        "gain_db": 0.0,
        "instruct": "Bright, crisp documentary storyteller, clear diction, lively comedic timing, never rushed",
        "text": "Engineers built the road through floors five to seven on its own pillars—never touching the building."
    },
    {
        "id": 5,
        "beat": "05_soundproof",
        "light": "day",
        "emotion": "05_soundproof",
        "speaker": "Aiden",
        "min_wps": 3.4,
        "max_wps": 3.6999999999999997,
        "gap_after": 0.17,
        "gain_db": 0.0,
        "instruct": "Bright, crisp documentary storyteller, clear diction, lively comedic timing, never rushed",
        "text": "A thick soundproof tube wraps the lane, so workers above barely hear a single car."
    },
    {
        "id": 6,
        "beat": "06_elevator",
        "light": "day",
        "emotion": "06_elevator",
        "speaker": "Aiden",
        "min_wps": 3.25,
        "max_wps": 3.55,
        "gap_after": 0.18,
        "gain_db": 0.0,
        "instruct": "Bright, crisp documentary storyteller, clear diction, lively comedic timing, never rushed",
        "text": "Inside, the elevator skips straight from floor four to floor eight."
    },
    {
        "id": 7,
        "beat": "07_tenant",
        "light": "day",
        "emotion": "07_tenant",
        "speaker": "Aiden",
        "min_wps": 3.3000000000000003,
        "max_wps": 3.6,
        "gap_after": 0.22,
        "gain_db": 0.0,
        "instruct": "Bright, crisp documentary storyteller, clear diction, lively comedic timing, never rushed",
        "text": "And on the directory, the highway is officially listed as a rent-paying tenant."
    },
    {
        "id": 8,
        "beat": "08_payoff",
        "light": "day",
        "emotion": "08_payoff",
        "speaker": "Aiden",
        "min_wps": 3.35,
        "max_wps": 3.65,
        "gap_after": 0.0,
        "gain_db": 0.0,
        "instruct": "Bright, crisp documentary storyteller, clear diction, lively comedic timing, never rushed",
        "text": "Even wilder—tear the tower down tomorrow, and that highway bridge still stands right in midair."
    }
]
torch.manual_seed(42); torch.cuda.manual_seed_all(42)
_dev = "cuda:0" if torch.cuda.is_available() else "cpu"
_dtype = torch.float16 if torch.cuda.is_available() else torch.float32
model = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice", device_map=_dev, dtype=_dtype)
whisper = WhisperModel("small.en", device="cpu", compute_type="int8")

def trim(x, thresh=-40.0):
    a = 10 ** (thresh / 20.0)
    idx = np.where(np.abs(x) > a)[0]
    if len(idx) == 0: return x
    p = int(0.012 * SR)
    return x[max(0, idx[0]-p):min(len(x), idx[-1]+p)]

def tempo(x, r):
    r = float(np.clip(r, 0.95, 1.95))
    if abs(r-1.0) < 0.02: return x
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as a, tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as b:
        ip, op = a.name, b.name
    try:
        sf.write(ip, x, SR, subtype="FLOAT")
        subprocess.check_call(["ffmpeg","-y","-loglevel","error","-i",ip,"-filter:a",f"atempo={r:.4f}","-ar",str(SR),"-ac","1",op])
        y,_ = sf.read(op, dtype="float32")
        return np.asarray(y, dtype=np.float32)
    finally:
        for p in (ip, op):
            if os.path.exists(p): os.remove(p)

segs, timings = [], []
cursor = 0.05
for i, ln in enumerate(LINES):
    torch.manual_seed(42+i); torch.cuda.manual_seed_all(42+i)
    wavs, sr = model.generate_custom_voice(text=ln["text"], language="English", speaker="Aiden", instruct=ln["instruct"], max_new_tokens=1024)
    x = np.asarray(wavs[0], dtype=np.float32)
    if x.ndim > 1: x = x.mean(axis=1)
    if sr != SR:
        g = np.gcd(SR, sr); x = signal.resample_poly(x, SR//g, sr//g).astype(np.float32)
    x = trim(x)
    wc = len(ln["text"].split())
    wps0 = wc / (len(x)/SR)
    x = tempo(x, ln["max_wps"]/wps0)
    rms = float(np.sqrt(np.mean(x**2)+1e-9))
    x = np.clip(x * (0.14/rms) * (10 ** (ln["gain_db"]/20.0)), -0.96, 0.96)
    start = cursor; end = start + len(x)/SR
    timings.append({**{k:ln[k] for k in ("id","beat","light","emotion","text","instruct","gain_db")},
                    "start":round(start,3), "end":round(end,3),
                    "wps":round(wc/(end-start),2)})
    sf.write(os.path.join(OUT, f"line_{i:02d}.wav"), x, SR, subtype="FLOAT")
    segs.append(x); cursor = end
    if i < len(LINES)-1:
        segs.append(np.zeros(int(ln["gap_after"]*SR), dtype=np.float32)); cursor += ln["gap_after"]
segs.append(np.zeros(int(0.35*SR), dtype=np.float32))
y24 = np.concatenate(segs)
if len(y24)/SR > 38.0:
    y24 = tempo(y24, (len(y24)/SR)/37.0)
g = np.gcd(SR,48000)
y48 = signal.resample_poly(y24,48000//g,SR//g)
voice = os.path.join(OUT,"voice.wav")
sf.write(voice, np.clip(y48,-1,1), 48000, subtype="PCM_16")

vy, vs = sf.read(voice, dtype="float32")
if vs != 16000:
    gg = np.gcd(16000,vs); v16 = signal.resample_poly(vy,16000//gg,vs//gg).astype(np.float32)
else: v16 = vy
wsegs,_ = whisper.transcribe(v16, word_timestamps=True, vad_filter=False)
words=[]
for s in wsegs:
    for w in (s.words or []):
        wd="".join(c for c in w.word.strip() if c.isalnum() or c in "'’-")
        if not wd: continue
        li=next((k for k,t in enumerate(timings) if t["start"] <= float(w.start) <= t["end"]), 0)
        words.append({"w":wd,"line":li,"s":round(float(w.start),3),"e":round(float(w.end),3),"f":int(round(float(w.start)*FPS))})
words.sort(key=lambda x:(x["line"],x["s"]))
hop=48000//FPS
env=[round(min(1.0,float(np.sqrt(np.mean(y48[f*hop:(f+1)*hop]**2)))*5.0),4) if len(y48[f*hop:(f+1)*hop]) else 0.0 for f in range(int(len(y48)/hop))]
meta={"duration":round(len(y48)/48000,4),"total_frames":len(env),"fps":FPS,"speaker":"Ryan",
      "wps":round(sum(len(l["text"].split()) for l in LINES)/(len(y48)/48000),2),
      "first_word_s":words[0]["s"] if words else 0.05,"lines":timings}
for fn,obj in (("lines.json",meta),("words.json",words),("voice_env.json",env)):
    with open(os.path.join(OUT,fn),"w",encoding="utf-8") as f: json.dump(obj,f,ensure_ascii=False)
print("DONE", round(len(y48)/48000,2),"s words",len(words), flush=True)
for t in timings: print(t["beat"],t["wps"],"wps",flush=True)
