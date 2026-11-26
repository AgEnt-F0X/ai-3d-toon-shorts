"""Reads data/lines.json (from voice_align.py) and prints/writes the shot timing the story code needs."""
import json, sys
from pathlib import Path

P = Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()
meta = json.load(open(P / "data" / "lines.json", encoding="utf-8"))
words = json.load(open(P / "data" / "words.json", encoding="utf-8"))
fps, total, L = meta["fps"], meta["total_frames"], meta["lines"]

starts = [0] + [round(l["start"] * fps) for l in L[1:]]
ends = starts[1:] + [total]
shots = [{"id": i + 1, "beat": l["beat"], "f0": a, "f1": b, "dur": b - a, "light": l["light"]}
         for i, (l, a, b) in enumerate(zip(L, starts, ends))]
(P / "data" / "shots.json").write_text(json.dumps(shots, indent=2), encoding="utf-8")

print(f"TOTAL = {total}  ({total / fps:.2f} s)   words = {len(words)}   wps = {len(words) / (total / fps):.2f}")
print(f"LOOP_XFADE_START = {total - 18}")
print("SHOTS table for story.ts:")
for s in shots:
    print(f'  {{ id: {s["id"]}, a: {s["f0"]}, b: {s["f1"]}, light: "{s["light"]}" }},   // {s["beat"]}, {s["dur"] / fps:.1f}s')

warn = []
if not 40 <= total / fps <= 50: warn.append(f"duration ({total / fps:.1f}s) outside 40-50 s")
if not 3.3 <= len(words) / (total / fps) <= 4.2: warn.append(f"words/sec ({len(words) / (total / fps):.2f}) outside 3.3-4.2")
for s in shots:
    if s["dur"] < 45: warn.append(f'shot {s["id"]} shorter than 1.5 s ({s["dur"]} frames)')
    if s["dur"] > 150: warn.append(f'shot {s["id"]} longer than 5 s ({s["dur"]} frames)')
print("WARNINGS: " + ("; ".join(warn) if warn else "none"))
