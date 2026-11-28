"""Time-pace Kaggle Qwen3-TTS voice.wav per line via pitch-preserving FFmpeg atempo
to hit crisp viral pacing (3.45-3.75 wps, ~41.0s total) while keeping Whisper word sync exact.
"""
import json, subprocess, wave
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
SR = 48000
FPS = 30

TARGET_WPS = {
    1: 3.28,
    2: 3.70,
    3: 3.65,
    4: 3.35,
    5: 3.55,
    6: 3.60,
    7: 3.35,
    8: 3.45,
}
GAPS = {1: 0.14, 2: 0.16, 3: 0.16, 4: 0.14, 5: 0.16, 6: 0.26, 7: 0.16, 8: 0.0}

def read_wav(p: Path) -> np.ndarray:
    with wave.open(str(p), "rb") as wf:
        raw = wf.readframes(wf.getnframes())
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0

def write_wav(p: Path, y: np.ndarray):
    pcm = (np.clip(y, -0.99, 0.99) * 32767.0).astype(np.int16)
    with wave.open(str(p), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())

def atempo_seg(y: np.ndarray, factor: float) -> np.ndarray:
    if abs(factor - 1.0) < 0.02:
        return y
    in_p = DATA / "_tmp_in.wav"
    out_p = DATA / "_tmp_out.wav"
    write_wav(in_p, y)
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", str(in_p),
        "-filter:a", f"atempo={factor:.4f}", str(out_p)
    ], check=True)
    res = read_wav(out_p)
    in_p.unlink(missing_ok=True)
    out_p.unlink(missing_ok=True)
    return res

def main():
    wav_raw = read_wav(DATA / "voice.wav")
    lines_meta = json.loads((DATA / "lines.json").read_text(encoding="utf-8"))
    words_old = json.loads((DATA / "words.json").read_text(encoding="utf-8"))

    chunks = [np.zeros(int(round(0.080 * SR)), dtype=np.float32)]
    cursor = 0.080
    new_lines = []
    new_words = []

    for lm in lines_meta["lines"]:
        lid = lm["id"]
        old_s, old_e = float(lm["start"]), float(lm["end"])
        seg = wav_raw[int(old_s * SR): int(old_e * SR)]
        n_words = len(lm["text"].replace("—", " ").split())
        old_dur = max(0.1, old_e - old_s)
        old_wps = n_words / old_dur
        tgt_wps = TARGET_WPS.get(lid, 3.55)
        factor = max(0.82, min(1.85, tgt_wps / max(old_wps, 0.5)))

        paced = atempo_seg(seg, factor)
        new_dur = len(paced) / SR
        actual_factor = old_dur / max(new_dur, 0.05)

        # Remap words belonging to this line (0-indexed line = lid - 1)
        for w in words_old:
            if w["line"] == lid - 1:
                ws = cursor + (w["s"] - old_s) / actual_factor
                we = cursor + (w["e"] - old_s) / actual_factor
                ws = round(min(max(ws, cursor), cursor + new_dur), 3)
                we = round(min(max(we, ws + 0.04), cursor + new_dur), 3)
                new_words.append({"w": w["w"], "line": lid - 1, "s": ws, "e": we, "f": int(round(ws * FPS))})

        new_lines.append({
            "id": lid, "beat": lm["beat"], "act": lm["act"], "text": lm["text"],
            "start": round(cursor, 4), "end": round(cursor + new_dur, 4),
            "wps": round(n_words / new_dur, 2),
        })
        chunks.append(paced)
        cursor += new_dur
        gap = GAPS.get(lid, 0.15)
        if gap > 0:
            chunks.append(np.zeros(int(round(gap * SR)), dtype=np.float32))
            cursor += gap
        print(f"L{lid:02d}: {old_dur:.2f}s ({old_wps:.2f} wps) -> {new_dur:.2f}s ({n_words/new_dur:.2f} wps)")

    chunks.append(np.zeros(int(round(0.350 * SR)), dtype=np.float32))
    full_wav = np.concatenate(chunks).astype(np.float32)
    total_frames = int(round((len(full_wav) / SR) * FPS))
    exact_dur = total_frames / FPS
    target_n = int(round(exact_dur * SR))
    full_wav = full_wav[:target_n] if len(full_wav) >= target_n else np.pad(full_wav, (0, target_n - len(full_wav)))
    write_wav(DATA / "voice.wav", full_wav)

    hop = SR // FPS
    env = []
    for f in range(total_frames):
        sf = full_wav[f * hop: (f + 1) * hop]
        r = float(np.sqrt(np.mean(sf ** 2))) if len(sf) else 0.0
        env.append(round(min(1.0, r * 4.5), 4))
    (DATA / "voice_env.json").write_text(json.dumps(env[1:] + [0.0]), encoding="utf-8")

    shots = []
    cur = 0
    for idx, lm in enumerate(new_lines):
        b = total_frames if idx == len(new_lines) - 1 else int(round(0.5 * (lm["end"] + new_lines[idx + 1]["start"]) * FPS))
        shots.append({"id": idx + 1, "a": cur, "b": b, "light": lm["act"], "note": lm["beat"]})
        cur = b

    (DATA / "shots.json").write_text(json.dumps(shots, indent=2), encoding="utf-8")
    (DATA / "lines.json").write_text(json.dumps({
        "duration": round(exact_dur, 4), "total_frames": total_frames, "fps": FPS,
        "lines": new_lines, "shots": shots
    }, indent=2), encoding="utf-8")
    (DATA / "words.json").write_text(json.dumps(new_words, indent=2), encoding="utf-8")
    print(f"PACED VOICE READY: {exact_dur:.2f}s ({total_frames} frames, {len(new_words)} words, {len(new_words)/exact_dur:.2f} wps)")

if __name__ == "__main__":
    main()
