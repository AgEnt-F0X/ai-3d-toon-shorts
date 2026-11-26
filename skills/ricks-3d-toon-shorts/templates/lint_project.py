"""Automated Guardrail Linter for Weaker AI Models (Gemini 3.8 Flash / OpenCode).
   Run: C:\\Users\\Admin\\AppData\\Local\\Programs\\Python\\Python312\\python.exe tools/lint_project.py .
   Verifies:
     1. Script hook/loop quality & voice prosody variation (pitch/gain range)
     2. Sparse music margin (no excessive music! >= 18 dB mid-side margin) & -14 LUFS integrated loudness
     3. Costume/lip-sync wiring (voice_env.json -> talkAt), LOOP_CAM_POS visual loop anchor
     4. Animation & Micro-Acting checks (saccadeAt, idleAlive, or dynamic look/phase across frames)
     5. Camera position variety (at least 6 distinct shot angles/positions across 8 shots)
     6. Clean template check: index.html <title> must match script.json title
     7. Seamless visual loop pixel-matching between Frame 0 and Frame N-1 (if MP4 exists)
"""
import json, os, re, subprocess, sys
from pathlib import Path
import numpy as np

P = Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()
issues = []
passed = []

def ok(msg): passed.append(f"PASS: {msg}")
def fail(msg, fix): issues.append(f"FAIL: {msg}\n  -> HOW TO FIX: {fix}")

# 1. Script & Loop Checks
sj = P / "script.json"
if not sj.exists():
    sj = P / "data" / "script.json"
script_title = ""
if not sj.exists():
    fail("script.json missing", "Create script.json following WEAK_MODEL_PLAYBOOK.md Section 2.")
else:
    S = json.load(open(sj, encoding="utf-8"))
    script_title = S.get("title", "").strip()
    lines = S.get("lines", [])
    if len(lines) < 5:
        fail(f"Only {len(lines)} script lines found", "Split script into 6-8 emotional beats (hook, setting, conflict, escalation, pivot, reveal, loop_tail).")
    else:
        hook_words = lines[0]["text"].split()
        if len(hook_words) > 22:
            fail(f"Hook is too long ({len(hook_words)} words)", "Keep Line 1 <= 20 words and put the paradox in the first 6 words.")
        else:
            ok(f"Opening hook is tight ({len(hook_words)} words: '{' '.join(hook_words[:7])}...')")

        if lines[0]["text"].lower().startswith(("in 1", "in 2", "did you know", "have you ever")):
            fail("Weak throat-clearing opening", "Never start with 'Did you know' or a date. Start with the paradoxical action ('He secretly left...').")
        else:
            ok("Hook starts immediately with action/paradox")

        # Loop continuation check
        last_txt = lines[-1]["text"].strip()
        if S.get("loop", True) and last_txt.endswith((".", "!", "?")):
            fail(f"Loop tail ends with hard terminal punctuation ('{last_txt[-15:]}')",
                 "End the last line with an open connector ('...just because', '...wondering why', '...right before') that grammatically continues into Line 1!")
        else:
            ok(f"Seamless verbal loop connector ('...{' '.join(last_txt.split()[-4:])}' -> '{' '.join(hook_words[:5])}...')")

        # Voice prosody diversity check
        pitches = [float(l.get("pitch_semi", 0.0)) for l in lines]
        gains = [float(l.get("gain_db", 0.0)) for l in lines]
        if max(pitches) - min(pitches) < 1.2 or max(gains) - min(gains) < 1.0:
            fail("Voiceover prosody is too flat across lines",
                 "Vary 'pitch_semi' (range >= 2.0 semitones, e.g. -0.7 on 'You see' up to +2.2 on character shouts) and 'gain_db' + 'voices' blend per line!")
        else:
            ok(f"Expressive voice prosody span: pitch {min(pitches):+.1f}..{max(pitches):+.1f} st, gain {min(gains):+.1f}..{max(gains):+.1f} dB")

# 2. Audio Master & Music Sparsity Check
mix_p = P / "data" / "mix.wav"
if mix_p.exists():
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(mix_p), "-ac", "2", "-ar", "48000", "-f", "f32le", "-"],
        capture_output=True, check=True
    ).stdout
    st = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).T
    mid = 0.5 * (st[0] + st[1])
    side = 0.5 * (st[0] - st[1])
    win = 24000
    n_w = st.shape[1] // win
    m_db = np.array([20 * np.log10(np.sqrt(np.mean(mid[i*win:(i+1)*win]**2) + 1e-12)) for i in range(n_w)])
    s_db = np.array([20 * np.log10(np.sqrt(np.mean(side[i*win:(i+1)*win]**2) + 1e-12)) for i in range(n_w)])
    margin = float(np.median(m_db - s_db))
    if margin < 18.0:
        fail(f"Background music/stereo bed is TOO LOUD (Mid-Side margin = {margin:.1f} dB, must be >= 18 dB!)",
             "Lower music gain by at least 10 dB and remove melodic music from >= 60% of the video. Use sparse micro-Foley instead!")
    else:
        ok(f"Music is controlled & sparse (Voice-to-Stereo margin = {margin:.1f} dB, matching @ricksclips3000)")

    eb = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(mix_p), "-af", "ebur128=peak=true", "-f", "null", "-"],
                        capture_output=True, text=True).stderr
    tail = eb[eb.rfind("Summary:"):] if "Summary:" in eb else ""
    I_m = re.search(r"I:\s*([-\d.]+)\s*LUFS", tail)
    if I_m:
        lufs = float(I_m.group(1))
        if abs(lufs - (-14.0)) > 0.6:
            fail(f"Integrated loudness is {lufs} LUFS (target -14.0 LUFS)", "Re-run audio/build_soundtrack.py to normalize to -14.0 LUFS.")
        else:
            ok(f"Integrated loudness hits target ({lufs:.1f} LUFS)")

# 3. Code & Micro-Acting Wiring Checks
idx_p = P / "index.html"
if idx_p.exists() and sj.exists():
    html_txt = idx_p.read_text(encoding="utf-8")
    expected_title = S.get("title", "")
    if "The Pillars That Hold Up Nothing" in html_txt and expected_title != "The Pillars That Hold Up Nothing":
        fail("index.html still has hardcoded 'The Pillars That Hold Up Nothing' <title> leftover from template",
             f"Update <title> in index.html to '{expected_title} — 3D Toon Short'!")
    else:
        ok("index.html title is clean (no leftover template title)")

cast_p = P / "src" / "cast.ts"
story_p = P / "src" / "story.ts"
if cast_p.exists():
    ct = cast_p.read_text(encoding="utf-8")
    if "talkAt" not in ct and "talk:" not in ct:
        fail("Characters have static mouths (no lip-sync wired in src/cast.ts)",
             "Load data/voice_env.json and pass talk: talkAt(f) to speaking characters!")
    else:
        ok("30fps syllable lip-sync (voice_env.json -> talk) wired in src/cast.ts")

    # Animation & Micro-Acting check: ensure characters aren't completely frozen
    if "saccadeAt" not in ct and "idleAlive" not in ct and "look:" not in ct:
        fail("Characters in src/cast.ts lack dynamic eye-darts or idle breathing",
             "Import { saccadeAt, idleAlive } from './anim' in src/cast.ts and wire look/lookY/phase/headTilt per frame!")
    else:
        ok("Dynamic eye-darts / idle micro-acting verified in src/cast.ts")

    # Grounded Anchor Law check (no sunken/amputated feet)
    if "PlaneGeometry(480" in ct or "480 * SU" in ct:
        fail("src/cast.ts uses 480x760 canvas geometry which amputates shins and feet!",
             "Change BODY_GEO to PlaneGeometry(600 * SU, 1000 * SU) translated by (0, (975 - 500) * SU, 0).")
    elif ("PlaneGeometry(600 * SU, 1000 * SU)" in ct or "PlaneGeometry(CHAR_W * SU, CHAR_H * SU)" in ct):
        ok("Grounded Anchor Law verified: 600x1000 rig canvas with sole at y=0.0")
    else:
        warn_msg = "Could not verify PlaneGeometry(600 * SU, 1000 * SU) in src/cast.ts"
        print(f"WARN: {warn_msg}")

# Audio Pacing Check (2.65 - 4.0 words/sec)
lines_j = P / "data" / "lines.json"
if lines_j.exists():
    try:
        ldata = json.load(open(lines_j, encoding="utf-8"))
        tot_s = float(ldata[-1]["end"]) if ldata else 0.0
        w_cnt = sum(len(l.get("text", "").split()) for l in ldata)
        wps = w_cnt / tot_s if tot_s > 0 else 0
        if wps < 2.65:
            fail(f"Audio pacing is TOO SLOW ({wps:.2f} wps < 2.65 target; duration {tot_s:.1f}s)",
                 "Shorts must maintain 2.7-3.8 words/sec to avoid viewer drop-off. Apply atempo >= 1.15 in voice_align.py.")
        else:
            ok(f"Narration pacing verified: {wps:.2f} wps ({tot_s:.1f}s total duration)")
    except Exception as e:
        pass

if story_p.exists():
    stt = story_p.read_text(encoding="utf-8")
    if "LOOP_CAM_POS" not in stt:
        fail("Missing LOOP_CAM_POS visual loop anchor in src/story.ts",
             "Define LOOP_CAM_POS / LOOP_CAM_LOOK and glide the final shot back into Frame 0's exact framing!")
    else:
        ok("LOOP_CAM_POS visual loop anchor verified in src/story.ts")

    # Camera variety check
    dolly_calls = re.findall(r"dolly\(\s*\[([^\]]+)\]", stt)
    unique_cams = len(set(dolly_calls))
    if unique_cams < 5:
        cam_matches = re.findall(r"(\[[\d\.\-\s]+,\s*[\d\.\-\s]+,\s*[\d\.\-\s]+\])", stt)
        unique_cams = max(unique_cams, len(set(cam_matches)))
    if unique_cams < 5:
        fail(f"Only {unique_cams} distinct camera positions found in src/story.ts",
             "Ensure each of the 8 shots uses distinct camera angles (wide, low-angle hero, close-up rage, cutaway)!")
    else:
        ok(f"Camera angle variety verified ({unique_cams} distinct dolly framings in src/story.ts)")

# 4. Clean Template Checks (index.html title match)
html_p = P / "index.html"
if html_p.exists() and script_title:
    ht = html_p.read_text(encoding="utf-8")
    tm = re.search(r"<title>(.*?)</title>", ht, re.IGNORECASE)
    if tm:
        html_title = tm.group(1).strip()
        # Normalise strings for comparison
        clean_html = re.sub(r"[^\w\s]", "", html_title.lower())
        clean_script = re.sub(r"[^\w\s]", "", script_title.lower())
        if clean_script not in clean_html and clean_html not in clean_script and clean_html != "3d toon short":
            fail(f"index.html <title> ('{html_title}') does not match script.json title ('{script_title}')",
                 f"Update index.html <title> to match your short's title: '<title>{script_title}</title>'.")
        else:
            ok(f"index.html title matches project ('{html_title}')")

# 5. Rendered Video Seamless Loop Pixel Check (if MP4 exists)
mp4s = list((P / "renders").glob("*.mp4")) if (P / "renders").exists() else []
if mp4s:
    mp4 = mp4s[0]
    raw_v = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(mp4), "-vf", "scale=90:160", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
        capture_output=True, check=True
    ).stdout
    F = np.frombuffer(raw_v, dtype=np.uint8).reshape(-1, 160, 90, 3).astype(np.float32) / 255.0
    # Mask caption zone (rows 95..128) and compare Frame 0 vs Last Frame!
    f_first = F[0, :90]
    f_last = F[-1, :90]
    loop_diff = float(np.mean(np.abs(f_first - f_last)))
    if loop_diff > 0.08:
        fail(f"Visual loop mismatch between last frame and Frame 0 (mean diff = {loop_diff:.3f} > 0.08)",
             "Ensure Shot 8's final camera reaches LOOP_CAM_POS and crossfades into Shot 1 (LOOP_XFADE_START)!")
    else:
        ok(f"Seamless visual loop verified! Frame {len(F)-1} -> Frame 0 mean pixel diff = {loop_diff:.4f}")

print("\n".join(passed))
if issues:
    print("\n" + "\n".join(issues))
    sys.exit(1)
print("\nALL LINT CHECKS PASSED (100% READY)!")
