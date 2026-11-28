"""Beat-Paced Single-Narrator TTS + Alignment for Chicago City Lift Short.
Locks single Kokoro speaker blend (0.72 * am_michael + 0.28 * am_puck) with
beat-chunked pacing (brisk setup ~1.30x, deliberate numbers ~1.20x, 260ms comedic twist pause,
single-pass polyphase pitch inflection on Beat 7 'Wait...?' without slapback echo),
50ms clean pre-pad, and 350ms clean silence tail after final word 'mud.'.
"""
import gc, json, math, re, subprocess
from pathlib import Path
import numpy as np
from kokoro_onnx import Kokoro
import onnxruntime as rt
from difflib import SequenceMatcher

ROOT = Path(__file__).resolve().parent.parent
KDIR = Path.home() / ".faceless-shorts" / "kokoro"
SR_TTS = 24000
SR_OUT = 48000
FPS = 30

norm = lambda w: re.sub(r"[^a-z0-9]+", "", w.lower())

def trim(x, thr=0.006):
    idx = np.where(np.abs(x) > thr)[0]
    if not len(idx):
        return x
    a = max(0, idx[0] - int(0.008 * SR_TTS))
    b = min(len(x), idx[-1] + int(0.018 * SR_TTS))
    out = x[a:b].copy()
    fade = min(int(0.010 * SR_TTS), len(out) // 4)
    if fade > 0:
        out[:fade] *= np.linspace(0.0, 1.0, fade)
        out[-fade:] *= np.linspace(1.0, 0.0, fade)
    return out

def synth_shifted(k, text, voice, speed, pitch_semi):
    pf = 2.0 ** (pitch_semi / 12.0)
    k_spd = float(np.clip(speed / pf, 0.75, 1.65))
    raw_x, _ = k.create(text, voice=voice, speed=k_spd, lang="en-us")
    x = trim(np.asarray(raw_x, dtype=np.float64))
    if abs(pitch_semi) > 0.08 and len(x) > 64:
        from scipy import signal
        up = 100
        down = max(50, int(round(100 * pf)))
        g = math.gcd(up, down)
        x = signal.resample_poly(x, up // g, down // g)
    return x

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
    out_dir = ROOT / "data"
    out_dir.mkdir(parents=True, exist_ok=True)

    so = rt.SessionOptions()
    so.enable_cpu_mem_arena = False
    so.enable_mem_pattern = True
    so.enable_mem_reuse = True
    so.intra_op_num_threads = 1
    sess = rt.InferenceSession(str(KDIR / "kokoro-v1.0.onnx"), sess_options=so, providers=["CPUExecutionProvider"])
    k = Kokoro.from_session(sess, str(KDIR / "voices-v1.0.bin"))
    vbank = np.load(str(KDIR / "voices-v1.0.bin"))
    v_vec = (0.72 * vbank["am_michael"] + 0.28 * vbank["am_puck"]).astype(np.float32)

    lead_s = float(S.get("lead", 0.05))
    outro_s = float(S.get("outro", 0.35))
    default_gap = float(S.get("gap", 0.14))

    chunks = [np.zeros(int(round(lead_s * SR_TTS)), dtype=np.float64)]
    t = lead_s
    lines_meta = []

    for idx, ln in enumerate(S["lines"]):
        spd = float(ln.get("speed", 1.24)) * 1.12
        pitch_semi = float(ln.get("pitch_semi", 0.0))
        gain_db = float(ln.get("gain_db", 0.0))

        x = synth_shifted(k, ln["text"], v_vec, spd, pitch_semi)
        x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * 0.16 * (10.0 ** (gain_db / 20.0))
        dur_ln = len(x) / SR_TTS
        t_start, t_end = t, t + dur_ln

        gap_s = 0.0 if idx == len(S["lines"]) - 1 else float(ln.get("gap_after", default_gap))
        gap = np.zeros(int(round(gap_s * SR_TTS)), dtype=np.float64)
        chunks.extend([x, gap])
        t += (len(x) + len(gap)) / SR_TTS

        lines_meta.append({
            "i": idx, "id": ln["id"], "beat": ln["beat"], "light": ln["light"],
            "emotion": ln["emotion"], "speed": round(spd, 3), "pitch_semi": pitch_semi,
            "gain_db": gain_db, "text": ln["text"],
            "start": round(t_start, 3), "end": round(t_end, 3),
        })
        print(f"L{idx+1:02d} [{t_start:6.2f}s->{t_end:6.2f}s] {ln['beat']:18s} | {ln['text']}", flush=True)

    del k, sess, vbank
    gc.collect()

    from scipy import signal
    from scipy.io import wavfile
    chunks.append(np.zeros(int(round(outro_s * SR_TTS)), dtype=np.float64))
    y24 = np.concatenate(chunks)
    total_frames = int(round((len(y24) / SR_TTS) * FPS))
    exact_dur = total_frames / FPS
    target_n48 = int(round(exact_dur * SR_OUT))

    y48 = signal.resample_poly(y24, 2, 1)
    y48 = y48[:target_n48] if len(y48) >= target_n48 else np.pad(y48, (0, target_n48 - len(y48)))
    y48 = signal.sosfilt(signal.butter(1, 75, btype="highpass", fs=SR_OUT, output="sos"), y48)
    y48 = y48 / (np.max(np.abs(y48)) + 1e-9) * 0.88

    wavfile.write(out_dir / "voice.wav", SR_OUT, (y48 * 32767).astype(np.int16))

    spf = SR_OUT // FPS
    env30 = [float(np.sqrt(np.mean(y48[fi * spf: min(len(y48), (fi + 1) * spf)] ** 2))) for fi in range(total_frames)]
    env_arr = np.array(env30)
    p92 = np.percentile(env_arr[env_arr > 0.01], 92) if np.any(env_arr > 0.01) else 1.0
    env_norm = [round(float(np.clip(v / max(p92, 1e-6), 0.0, 1.0)), 3) for v in env_arr]
    (out_dir / "voice_env.json").write_text(json.dumps(env_norm[1:] + [0.0]), encoding="utf-8")

    heard = []
    try:
        from faster_whisper import WhisperModel
        pcm16k = subprocess.run(
            ["ffmpeg", "-threads", "2", "-v", "error", "-i", str(out_dir / "voice.wav"), "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
            capture_output=True, check=True
        ).stdout
        wm = WhisperModel("tiny.en", device="cpu", compute_type="int8")
        segs, _ = wm.transcribe(np.frombuffer(pcm16k, dtype=np.float32), word_timestamps=True, vad_filter=False)
        heard = [(w.word.strip(), w.start + 0.02, w.end) for s in segs if s.words for w in s.words]
    except Exception as e:
        print(f"Whisper tiny.en fallback ({e}); using line-bounded proportional alignment", flush=True)

    toks = [(w, i) for i, ln in enumerate(S["lines"]) for w in ln["text"].replace("—", " ").split() if norm(w)]
    if heard:
        times = align([w for w, _ in toks], heard, 0.0, exact_dur)
    else:
        times = []
        for i, lm in enumerate(lines_meta):
            lw = [w for w in S["lines"][i]["text"].replace("—", " ").split() if norm(w)]
            tot_ch = max(1, sum(len(norm(w)) for w in lw))
            cur_t = lm["start"]
            dur_l = lm["end"] - lm["start"]
            for w in lw:
                dw = dur_l * (len(norm(w)) / tot_ch)
                times.append((cur_t, cur_t + dw * 0.9))
                cur_t += dw

    words = []
    for (w, li), (ws, we) in zip(toks, times):
        lo, hi = lines_meta[li]["start"], lines_meta[li]["end"]
        s_cl = round(min(max(ws, lo), hi), 3)
        e_cl = round(min(max(we, s_cl + 0.04), hi), 3)
        words.append({"w": w, "line": li, "s": s_cl, "e": e_cl, "f": int(round(s_cl * FPS))})

    shots = []
    cur = 0
    for idx, lm in enumerate(lines_meta):
        b = total_frames if idx == len(lines_meta) - 1 else int(round(0.5 * (lm["end"] + lines_meta[idx + 1]["start"]) * FPS))
        shots.append({"id": idx + 1, "a": cur, "b": b, "light": lm["light"], "note": lm["beat"]})
        lm["start_frame"] = shots[-1]["a"]
        lm["end_frame"] = shots[-1]["b"]
        cur = b

    wps = round(len(words) / exact_dur, 2)
    meta = {
        "duration": round(exact_dur, 4),
        "total_frames": total_frames,
        "fps": FPS,
        "loop": True,
        "wps": wps,
        "lines": lines_meta,
        "shots": shots,
    }
    (out_dir / "lines.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    (out_dir / "shots.json").write_text(json.dumps(shots, indent=2), encoding="utf-8")
    (out_dir / "words.json").write_text(json.dumps(words, indent=2), encoding="utf-8")
    (out_dir / "words.txt").write_text("\n".join(f"f{w['f']:04d}  {w['s']:6.2f}-{w['e']:6.2f}s  L{w['line']+1}  {w['w']}" for w in words), encoding="utf-8")
    print(f"VOICE READY: {exact_dur:.2f}s ({total_frames} frames @ {FPS}fps, {len(words)} words, {wps} wps)", flush=True)

if __name__ == "__main__":
    main()
