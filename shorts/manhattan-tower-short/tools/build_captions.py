"""Generate word-synced 2-3 word ASS captions from data/words.json in lower-center safe zone."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORDS_JSON = ROOT / "data" / "words.json"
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
        if cur and (cur[-1]["line"] != w["line"] or len(cur) >= 3 or any(p in cur[-1]["w"] for p in (".", "?", "—", ":"))):
            chunks.append(cur)
            cur = []
        cur.append(w)
    if cur:
        chunks.append(cur)
    return chunks

def main():
    words = json.loads(WORDS_JSON.read_text(encoding="utf-8"))
    chunks = chunk_words(words)

    header = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Arial Black,68,&H00FFFFFF,&H00FFFFFF,&H00000000,&H99000000,-1,0,0,0,100,100,1,0,1,7,3,2,60,60,470,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    events = []
    for ci, ch in enumerate(chunks):
        next_start = chunks[ci + 1][0]["s"] if ci + 1 < len(chunks) else ch[-1]["e"] + 0.15
        for wi, w in enumerate(ch):
            ev_s = w["s"]
            ev_e = ch[wi + 1]["s"] if wi + 1 < len(ch) else min(next_start, ch[-1]["e"] + 0.12)
            if ev_e <= ev_s:
                ev_e = ev_s + 0.05
            parts = []
            for j, item in enumerate(ch):
                txt = item["w"].upper()
                if j == wi:
                    parts.append(r"{\c&H004DD8FF&}" + txt + r"{\c&H00FFFFFF&}")
                else:
                    parts.append(txt)
            events.append(f"Dialogue: 0,{fmt_ts(ev_s)},{fmt_ts(ev_e)},Cap,,0,0,0,,{' '.join(parts)}")

    ASS_OUT.write_text(header + "\n".join(events) + "\n", encoding="utf-8")
    print(f"CAPTIONS READY: {len(chunks)} chunks, {len(events)} events -> {ASS_OUT}")

if __name__ == "__main__":
    main()
