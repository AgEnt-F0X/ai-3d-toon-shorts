"""Generate ground-truth script-locked Kingfisher-v3-style 1-2 word sentence-case white ASS captions."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORDS_JSON = ROOT / "data" / "words.json"
LINES_JSON = ROOT / "data" / "lines.json"
ASS_OUT = ROOT / "data" / "captions.ass"

def fmt_ts(sec: float) -> str:
    cs = max(0, int(round(sec * 100)))
    h = cs // 360000
    cs %= 360000
    m = cs // 6000
    cs %= 6000
    s = cs // 100
    c = cs % 100
    return f"{h}:{m:02d}:{s:02d}.{c:02d}"

def chunk_words(words):
    chunks = []
    cur = []
    for w in words:
        if cur and (
            cur[-1]["line"] != w["line"]
            or len(cur) >= 2
            or any(p in cur[-1]["w"] for p in (".", "?", "!", ":", ","))
        ):
            chunks.append(cur)
            cur = []
        cur.append(w)
    if cur:
        chunks.append(cur)
    return chunks

def main():
    words = json.loads(WORDS_JSON.read_text(encoding="utf-8"))
    meta = json.loads(LINES_JSON.read_text(encoding="utf-8"))
    shots = {s["id"] - 1: s for s in meta["shots"]}
    fps = meta.get("fps", 30)
    chunks = chunk_words(words)

    header = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Arial,74,&H00FFFFFF,&H00FFFFFF,&H00000000,&H99000000,-1,0,0,0,100,100,0,0,1,8,2,2,160,160,445,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    events = []
    for ci, ch in enumerate(chunks):
        line_idx = ch[0]["line"]
        shot_a = shots[line_idx]["a"] / fps if line_idx in shots else 0.0
        shot_b = shots[line_idx]["b"] / fps if line_idx in shots else 999.0
        ev_s = max(shot_a, ch[0]["s"])
        next_same = chunks[ci + 1][0]["s"] if (ci + 1 < len(chunks) and chunks[ci + 1][0]["line"] == line_idx) else shot_b
        ev_e = min(shot_b - 0.02, next_same, ch[-1]["e"] + 0.10)
        if ev_e < ev_s + 0.16 and ci + 1 < len(chunks) and chunks[ci + 1][0]["line"] == line_idx:
            ev_e = min(shot_b - 0.02, chunks[ci + 1][0]["s"])
        if ev_e <= ev_s:
            ev_e = min(shot_b, ev_s + 0.08)
        txt = " ".join(item["w"].strip() for item in ch if item["w"].strip())
        events.append(f"Dialogue: 0,{fmt_ts(ev_s)},{fmt_ts(ev_e)},Cap,,0,0,0,,{txt}")

    ASS_OUT.write_text(header + "\n".join(events) + "\n", encoding="utf-8")
    print(f"CAPTIONS READY (ground-truth v3 locked): {len(chunks)} chunks -> {ASS_OUT}")

if __name__ == "__main__":
    main()
