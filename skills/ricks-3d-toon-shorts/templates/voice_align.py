"""Expressive Voiceover (ElevenLabs v4/v3 Native Emotion + Kokoro Fallback) + Whisper Alignment (v4).
   - Eliminates artificial resample_poly formant/chipmunk distortion when using ElevenLabs.
   - Maps script.json 'emotion' and 'speaker' to ElevenLabs inline audio tags, per-beat stability/style,
     and previous_text/next_text request stitching (including Line 8 -> Line 1 seamless loop inflection!).
   - Outputs identical data/voice.wav, data/words.json, data/lines.json, and data/voice_env.json contracts.
"""
import json, os, re, subprocess
from difflib import SequenceMatcher
from math import gcd
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io import wavfile
from faster_whisper import WhisperModel

ROOT = Path(__file__).resolve().parent.parent

# Load .env / .env.local from project root or parent
for env_cand in [ROOT / ".env", ROOT / ".env.local", ROOT.parent / ".env", ROOT.parent.parent / ".env"]:
    if env_cand.exists():
        try:
            from dotenv import load_dotenv
            load_dotenv(env_cand)
        except Exception:
            for line in env_cand.read_text(encoding="utf-8").splitlines():
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, v = line.split("=", 1)
                    os.environ.setdefault(k.strip(), v.strip().strip("'\""))

HOME = Path(os.environ.get("FACELESS_HOME", Path.home() / ".faceless-shorts"))
KDIR = HOME / "kokoro"
SR_TTS = 24000
SR_OUT = 48000

COLAB_URL = os.environ.get("COLAB_VOICE_URL") or os.environ.get("VOICESTUDIO_URL", "")
COLAB_KEY = os.environ.get("COLAB_VOICE_KEY") or os.environ.get("OMNIVOICE_API_KEY", "colab_voice")
COLAB_MODEL = os.environ.get("COLAB_VOICE_MODEL", "omnivoice")

ELEVEN_API_KEY = os.environ.get("ELEVENLABS_API_KEY", "").strip()
ELEVEN_MODEL = os.environ.get("ELEVENLABS_MODEL", "eleven_v4")

ELEVEN_VOICES = {
    "narrator": "JBFqnCBsd6RMkjVDRZzb",  # George - warm, dry-wit storyteller
    "doctor":   "N2lVS1w4EtoT3dr4eOWO",  # Callum - intense, dramatic character shout
    "mayor":    "nPczCjzI2devNBz1zQrb",  # Brian - booming, authoritative official
    "king":     "onwK4e9ZLuTAKqWW03F9",  # Daniel - regal, commanding
    "general":  "SOYHLrjzK2X1ezoPC6cr",  # Harry - fierce military commander
}

EMOTION_PRESETS = {
    "urgent_hook":     ("[urgent]",        0.38, 0.78, 0.55),
    "rising_tension":  ("[curious]",       0.42, 0.80, 0.45),
    "character_shout": ("[shouts]",        0.25, 0.75, 0.85),
    "ultimatum_sly":   ("[sarcastically]", 0.45, 0.80, 0.50),
    "mock_triumph":    ("[excited]",       0.35, 0.78, 0.65),
    "intimate_reveal": ("[whispers]",      0.62, 0.85, 0.30),
    "sly_punch":       ("[smug]",          0.42, 0.80, 0.55),
    "loop_connector":  ("[urgent]",        0.40, 0.80, 0.55),
}

norm = lambda w: re.sub(r"[^a-z0-9]+", "", w.lower())

def trim(x, thr=0.007):
    idx = np.where(np.abs(x) > thr)[0]
    if not len(idx):
        return x
    a = max(0, idx[0] - int(0.006 * SR_TTS))
    b = min(len(x), idx[-1] + int(0.018 * SR_TTS))
    return x[a:b]

def fit_slot_length(x, target_len):
    if target_len is None or abs(len(x) - target_len) <= 12:
        return x
    q = 1000
    p = max(1, int(round(q * target_len / max(len(x), 1))))
    g = gcd(p, q)
    y = signal.resample_poly(x, p // g, q // g)
    return y[:target_len] if len(y) >= target_len else np.pad(y, (0, target_len - len(y)))

def shape_emotion_envelope(x, emotion):
    n = len(x)
    u = np.linspace(0.0, 1.0, n)
    if emotion == "urgent_hook":
        env = 1.08 - 0.08 * np.sin(np.pi * u)
    elif emotion == "rising_tension":
        env = 0.94 + 0.18 * (u ** 1.5)
    elif emotion == "character_shout":
        env = 1.05 + 0.18 * np.sin(np.pi * u)
    elif emotion == "intimate_reveal":
        env = 0.90 + 0.12 * np.sin(np.pi * np.clip((u - 0.15) / 0.85, 0, 1))
    elif emotion == "loop_connector":
        env = 0.96 + 0.14 * (u ** 1.3)
    else:
        env = np.ones(n)
    return x * env

def synth_line_colab(colab_url, colab_key, ln, model="omnivoice"):
    """Synthesize line via Google Colab GPU (VoiceStudio / OmniVoice)."""
    import urllib.request, json, io
    url = colab_url.rstrip("/")
    if not url.startswith("http"):
        url = f"https://{url}"
    endpoint = f"{url}/v1/audio/speech"
    raw_spd = float(ln.get("speed", 1.12))
    spd = float(np.clip(raw_spd, 0.5, 2.0))
    payload = {
        "input": ln["text"],
        "model": ln.get("colab_model", model),
        "response_format": "wav",
        "speed": spd,
    }
    headers = {
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0",
    }
    if colab_key:
        headers["Authorization"] = f"Bearer {colab_key}"
    req = urllib.request.Request(endpoint, data=json.dumps(payload).encode("utf-8"), headers=headers)
    with urllib.request.urlopen(req, timeout=90) as resp:
        audio_bytes = resp.read()
    sr, data = wavfile.read(io.BytesIO(audio_bytes))
    if data.ndim > 1:
        data = data.mean(axis=1)
    if data.dtype == np.int16:
        x = data.astype(np.float64) / 32768.0
    elif data.dtype == np.int32:
        x = data.astype(np.float64) / 2147483648.0
    else:
        x = data.astype(np.float64)
    if sr != SR_TTS:
        q = 1000
        p = max(1, int(round(q * SR_TTS / sr)))
        g = gcd(p, q)
        x = signal.resample_poly(x, p // g, q // g)
    return trim(x)

def synth_line_elevenlabs(client, ln, prev_text, next_text, use_tags=True):
    speaker = ln.get("speaker", "narrator").lower()
    voice_id = ln.get("eleven_voice_id") or ELEVEN_VOICES.get(speaker, ELEVEN_VOICES["narrator"])
    emo = ln.get("emotion", "neutral")
    tag, stab, sim, style = EMOTION_PRESETS.get(emo, ("", 0.45, 0.80, 0.40))

    raw_spd = float(ln.get("speed", 1.12))
    el_speed = float(np.clip(0.82 + (raw_spd - 1.0) * 0.55, 0.85, 1.20))
    text_in = f"{tag} {ln['text']}".strip() if (use_tags and tag and "v3" in ELEVEN_MODEL) else ln["text"]

    pcm_stream = client.text_to_speech.convert(
        voice_id=voice_id,
        model_id=ELEVEN_MODEL,
        output_format="pcm_24000",
        text=text_in,
        previous_text=prev_text if speaker == "narrator" else None,
        next_text=next_text if speaker == "narrator" else None,
        voice_settings={
            "stability": stab,
            "similarity_boost": sim,
            "style": style,
            "use_speaker_boost": True,
            "speed": el_speed,
        },
    )
    pcm_bytes = b"".join(chunk for chunk in pcm_stream if chunk)
    x = np.frombuffer(pcm_bytes, dtype=np.int16).astype(np.float64) / 32768.0
    return trim(x)

def align(script_words, heard, t0, t1):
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
        L = [max(1, len(a[k])) for k in range(i, j)]
        tot = sum(L)
        c = lo
        for k, l in zip(range(i, j), L):
            d = (hi - lo) * l / tot
            times[k] = (c, c + d * 0.92)
            c += d
        i = j
    return times

def main():
    S = json.loads((ROOT / "script.json").read_text(encoding="utf-8"))
    raw_lines = S["lines"]
    n_lines = len(raw_lines)

    use_colab = bool(COLAB_URL)
    use_eleven = bool(ELEVEN_API_KEY) and not use_colab
    if use_colab:
        print(f"Using Google Colab VoiceStudio GPU ({COLAB_URL} | {COLAB_MODEL})...", flush=True)
    elif use_eleven:
        from elevenlabs.client import ElevenLabs
        el_client = ElevenLabs(api_key=ELEVEN_API_KEY)
        print(f"Using ElevenLabs TTS ({ELEVEN_MODEL}) with native emotion & loop stitching...", flush=True)
    else:
        from kokoro_onnx import Kokoro
        k = Kokoro(str(KDIR / "kokoro-v1.0.onnx"), str(KDIR / "voices-v1.0.bin"))
        vbank = np.load(str(KDIR / "voices-v1.0.bin"))
        print("COLAB_VOICE_URL / ELEVENLABS_API_KEY not set -> Falling back to local Kokoro TTS...", flush=True)

    has_slots = all("target_slot" in ln for ln in raw_lines)
    lines = []
    lead_s = float(S.get("lead", 0.02))
    chunks = [np.zeros(int(lead_s * SR_TTS), dtype=np.float64)] if not has_slots else None
    t = lead_s
    y24 = np.zeros(int(round(39.50 * SR_TTS)), dtype=np.float64) if has_slots else None

    for i, ln in enumerate(raw_lines):
        emo = ln.get("emotion", "neutral")
        gain_db = float(ln.get("gain_db", 0.0))
        pitch_st = float(ln.get("pitch_semi", 0.0))
        prev_txt = raw_lines[i - 1]["text"] if i > 0 else None
        next_txt = raw_lines[(i + 1) % n_lines]["text"]

        if use_colab:
            x = synth_line_colab(COLAB_URL, COLAB_KEY, ln, COLAB_MODEL)
        elif use_eleven:
            x = synth_line_elevenlabs(el_client, ln, prev_txt, next_txt)
        else:
            weights = ln.get("voices", {"am_michael": 1.0})
            tot_w = sum(weights.values())
            v_vec = sum((w / tot_w) * vbank[name] for name, w in weights.items()).astype(np.float32)
            spd = float(ln.get("speed", 1.18))
            pitch_factor = 2.0 ** (pitch_st / 12.0)
            raw_x, _ = k.create(ln["text"], voice=v_vec, speed=float(np.clip(spd / pitch_factor, 0.75, 1.65)), lang="en-us")
            x = trim(np.asarray(raw_x, dtype=np.float64))
            if abs(pitch_st) >= 0.05:
                q_r = 1000
                p_r = max(1, int(round(q_r / pitch_factor)))
                g_r = gcd(p_r, q_r)
                x = signal.resample_poly(x, p_r // g_r, q_r // g_r)

        if has_slots:
            s_slot, e_slot = float(ln["target_slot"][0]), float(ln["target_slot"][1])
            slot_len = int(round((e_slot - s_slot) * SR_TTS))
            x = fit_slot_length(x, slot_len)
            x = x / (np.sqrt(np.mean(x**2)) + 1e-9) * 0.16
            x = shape_emotion_envelope(x, emo) * (10.0 ** (gain_db / 20.0))
            i0 = int(round(s_slot * SR_TTS))
            y24[i0:i0 + len(x)] = x[:len(y24) - i0]
            t_start, t_end = s_slot, e_slot
        else:
            x = x / (np.sqrt(np.mean(x**2)) + 1e-9) * 0.16
            x = shape_emotion_envelope(x, emo) * (10.0 ** (gain_db / 20.0))
            dur_ln = len(x) / SR_TTS
            t_start, t_end = t, t + dur_ln
            gap_s = float(ln.get("gap", S.get("gap", 0.10)))
            gap = np.zeros(int(gap_s * SR_TTS), dtype=np.float64)
            chunks.extend([x, gap])
            t += (len(x) + len(gap)) / SR_TTS

        lines.append({
            "i": i, "id": ln.get("id", i + 1), "beat": ln.get("beat", f"beat_{i+1}"),
            "light": ln.get("light", "day"), "emotion": emo, "speaker": ln.get("speaker", "narrator"),
            "pitch_semi": pitch_st, "gain_db": gain_db, "text": ln["text"],
            "start": round(t_start, 3), "end": round(t_end, 3),
        })
        print(f"L{i+1:02d} [{t_start:6.2f}s->{t_end:6.2f}s] {emo:16s} | {ln['text']}", flush=True)

    if not has_slots:
        chunks.append(np.zeros(int(float(S.get("outro", 0.06)) * SR_TTS), dtype=np.float64))
        y24 = np.concatenate(chunks)
        total_frames = int(round((len(y24) / SR_TTS) * 30))
        exact_dur = total_frames / 30.0
    else:
        exact_dur = 39.50
        total_frames = 1185

    target_n48 = int(round(exact_dur * SR_OUT))
    y48 = signal.resample_poly(y24, 2, 1)
    y48 = y48[:target_n48] if len(y48) >= target_n48 else np.pad(y48, (0, target_n48 - len(y48)))
    y48 = signal.sosfilt(signal.butter(1, 80, btype="highpass", fs=SR_OUT, output="sos"), y48)
    y48 = y48 / (np.max(np.abs(y48)) + 1e-9) * 0.88

    data_dir = ROOT / "data"
    data_dir.mkdir(exist_ok=True)
    wavfile.write(data_dir / "voice.wav", SR_OUT, (y48 * 32767).astype(np.int16))

    spf = SR_OUT // 30
    env30 = [float(np.sqrt(np.mean(y48[fi * spf: min(len(y48), (fi + 1) * spf)]**2))) for fi in range(total_frames)]
    env_arr = np.array(env30)
    p92 = np.percentile(env_arr[env_arr > 0.01], 92) if np.any(env_arr > 0.01) else 1.0
    env_norm = [round(float(np.clip(v / max(p92, 1e-6), 0.0, 1.0)), 3) for v in env_arr]
    (data_dir / "voice_env.json").write_text(json.dumps(env_norm[1:] + [0.0]), encoding="utf-8")

    pcm16k = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(data_dir / "voice.wav"), "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
        capture_output=True, check=True
    ).stdout
    wm = WhisperModel("small.en", device="cpu", compute_type="int8")
    segs, _ = wm.transcribe(np.frombuffer(pcm16k, dtype=np.float32), word_timestamps=True, vad_filter=False)
    heard = [(w.word.strip(), w.start + 0.025, w.end) for s in segs if s.words for w in s.words]

    toks = [(w, i) for i, ln in enumerate(raw_lines) for w in ln["text"].split() if norm(w)]
    times = align([w for w, _ in toks], heard, 0.0, exact_dur)

    words = []
    for (w, li), (ws, we) in zip(toks, times):
        lo, hi = lines[li]["start"], lines[li]["end"]
        s_cl = round(min(max(ws, lo), hi), 3)
        e_cl = round(min(max(we, s_cl + 0.04), hi), 3)
        words.append({"w": w, "line": li, "s": s_cl, "e": e_cl, "f": int(round(s_cl * 30))})

    meta_lines = {"duration": round(exact_dur, 4), "total_frames": total_frames, "fps": 30, "loop": bool(S.get("loop", True)), "wps": round(len(words) / exact_dur, 2), "lines": lines}
    (data_dir / "lines.json").write_text(json.dumps(meta_lines, indent=2), encoding="utf-8")
    (data_dir / "words.json").write_text(json.dumps(words, indent=2), encoding="utf-8")
    (data_dir / "words.txt").write_text("\n".join(f"f{w['f']:04d}  {w['s']:6.2f}-{w['e']:6.2f}s  L{w['line']+1}  {w['w']}" for w in words), encoding="utf-8")
    print(f"VOICE & ALIGNMENT READY: {exact_dur:.2f}s ({total_frames} frames @ 30fps)!", flush=True)

if __name__ == "__main__":
    main()
