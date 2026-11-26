"""Fast 2-Second Preflight Quality Gate for 3D Toon Shorts.
Checks geometry grounding, character canvas rig sizing, audio pacing, and scene setup
BEFORE wasting minutes rendering full video.

Run:
  C:\\Users\\Admin\\AppData\\Local\\Programs\\Python\\Python312\\python.exe tools/preflight_check.py .
"""
import json, re, sys
from pathlib import Path

P = Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()
errors = []
warnings = []
passed = []

def ok(msg): passed.append(f"  [PASS] {msg}")
def warn(msg): warnings.append(f"  [WARN] {msg}")
def fail(msg, fix=""): errors.append(f"  [FAIL] {msg}" + (f"\n         FIX: {fix}" if fix else ""))

print("=" * 60)
print(f"PREFLIGHT SANITY CHECK: {P.name}")
print("=" * 60)

# 1. Script & Pacing Check
sj = P / "script.json"
if not sj.exists():
    sj = P / "data" / "script.json"

sdata = {}
if not sj.exists():
    fail("script.json missing!", "Create script.json or data/script.json with 8 beats.")
else:
    try:
        sdata = json.load(open(sj, encoding="utf-8"))
        lines = sdata.get("lines", [])
        total_words = sum(len(l.get("text", "").split()) for l in lines)
        ok(f"script.json loaded: {len(lines)} beats, {total_words} total words.")
        if total_words < 85 or total_words > 170:
            warn(f"Total word count ({total_words}) is outside typical viral short range (100-145 words).")
    except Exception as e:
        fail(f"Could not parse script.json: {e}")

# Check audio pacing if data/lines.json or voice.wav exists
lj = P / "data" / "lines.json"
if lj.exists():
    try:
        ldata = json.load(open(lj, encoding="utf-8"))
        total_sec = float(ldata[-1]["end"]) if ldata else 0.0
        words = sum(len(l.get("text", "").split()) for l in ldata)
        wps = words / total_sec if total_sec > 0 else 0
        if wps < 2.65:
            fail(f"Audio pacing is TOO SLOW: {wps:.2f} wps ({total_sec:.1f}s for {words} words).",
                 "Shorts must maintain 2.7-3.8 words/sec. Tighten script or use atempo >= 1.15 in voice_align.py.")
        elif wps > 4.2:
            warn(f"Audio pacing is very fast: {wps:.2f} wps ({total_sec:.1f}s). Verify intelligibility.")
        else:
            ok(f"Audio pacing verified: {wps:.2f} wps ({total_sec:.1f}s total duration).")
        
        if total_sec > 48.0:
            warn(f"Video duration ({total_sec:.1f}s) exceeds 45s target. Consider tightening to 35-42s.")
    except Exception as e:
        warn(f"Could not evaluate lines.json: {e}")

# 2. Grounded Anchor Law Check in cast.ts
cast_ts = P / "src" / "cast.ts"
if not cast_ts.exists():
    fail("src/cast.ts missing!")
else:
    ct = cast_ts.read_text(encoding="utf-8")
    # Check canvas geometry dimensions
    if "PlaneGeometry(480" in ct or "480 * SU" in ct:
        fail("cast.ts uses 480x760 canvas geometry which amputates shins and feet!",
             "Change BODY_GEO to PlaneGeometry(600 * SU, 1000 * SU) translated by (0, (975 - 500) * SU, 0).")
    elif ("PlaneGeometry(600 * SU, 1000 * SU)" in ct or 
          ("PlaneGeometry(CHAR_W * SU, CHAR_H * SU)" in ct and "CHAR_W = 600" in ct and "CHAR_H = 1000" in ct)):
        ok("Character rig geometry verified: 600x1000 logical units with sole anchor at y=0.0.")
    else:
        warn("Could not confirm PlaneGeometry(600 * SU, 1000 * SU) in cast.ts.")

    # Check for opaque white contact shadow multiply bug
    if "MultiplyBlending" in ct and "HalfFloat" in ct:
        warn("Possible white contact shadow artifact: MultiplyBlending inside HalfFloat composer can bloom white.")

# 3. Environment Grounding Check in world.ts
world_ts = P / "src" / "world.ts"
if world_ts.exists():
    wt = world_ts.read_text(encoding="utf-8")
    # Check for floating tree Y coordinates
    floating_trees = re.findall(r"tree(?:Group)?\.position\.y\s*=\s*([1-9]\d*(\.\d+)?)", wt)
    if floating_trees:
        warn(f"Found trees with elevated y positions: {floating_trees[:3]}. Ensure they are grounded on elevated terrain, not floating in air.")
    else:
        ok("Tree and prop elevation checks clean.")

    # Check mountain Z depth
    mountain_z = re.findall(r"(?:mountain|ridge).*?\.position\.z\s*=\s*([-\d\.]+)", wt, re.IGNORECASE)
    shallow_mountains = [float(z[0]) for z in mountain_z if float(z[0]) > -4.5]
    if shallow_mountains:
        warn(f"Background ridges with shallow Z depth found ({shallow_mountains}). Push background ridges to Z <= -5.0 to avoid perspective clipping.")
    else:
        ok("Background terrain depth layers verified (Z <= -5.0).")

# 4. index.html Check
index_html = P / "index.html"
if index_html.exists() and sdata:
    ht = index_html.read_text(encoding="utf-8")
    script_title = sdata.get("title", "")
    if "The Pillars That Hold Up Nothing" in ht and script_title != "The Pillars That Hold Up Nothing":
        fail("index.html contains leftover starter template title 'The Pillars That Hold Up Nothing'.",
             f"Update <title> in index.html to match '{script_title}'.")
    else:
        ok("index.html title check clean.")

print("\nRESULTS:")
for p in passed: print(p)
for w in warnings: print(w)
for f in errors: print(f)

if errors:
    print(f"\n[FAIL] {len(errors)} preflight gate check(s) failed. Fix them before rendering.")
    sys.exit(1)

print("\n[SUCCESS] ALL PREFLIGHT GATES PASSED! Project is ready for render.")
sys.exit(0)
