# Contact Sheet Generator with Burned-In Frame Labels & Shot IDs (engine/tools/sheet.py)
# Usage:
#   python engine/tools/sheet.py <video.mp4|stills_dir> <out_sheet.jpg> [stepFrames=30] [cols=6] [shots.json]
import os
import sys
import json
import subprocess
import tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFont

def generate_sheet_from_dir(stills_dir: str, out_path: str, cols = 6, shots_file = None):
    exts = {".jpg", ".jpeg", ".png", ".webp"}
    files = sorted([os.path.join(stills_dir, f) for f in os.listdir(stills_dir) if os.path.splitext(f)[1].lower() in exts])
    if not files:
        raise ValueError(f"No image files found in {stills_dir}")

    shots = []
    if shots_file and os.path.exists(shots_file):
        try:
            raw = json.load(open(shots_file, encoding="utf-8"))
            shots = raw if isinstance(raw, list) else raw.get("shots", [])
        except Exception as e:
            print(f"Warning: could not parse shots.json: {e}")

    thumb_w, thumb_h = 180, 320
    n = len(files)
    rows = (n + cols - 1) // cols
    pad = 8
    label_h = 28

    cell_w = thumb_w
    cell_h = thumb_h + label_h

    sheet_w = cols * cell_w + (cols + 1) * pad
    sheet_h = rows * cell_h + (rows + 1) * pad

    canvas = Image.new("RGB", (sheet_w, sheet_h), "#0a0a0f")
    draw = ImageDraw.Draw(canvas)

    try:
        font = ImageFont.truetype("arial.ttf", 16)
    except:
        font = ImageFont.load_default()

    for idx, fpath in enumerate(files):
        r = idx // cols
        c = idx % cols
        x = pad + c * (cell_w + pad)
        y = pad + r * (cell_h + pad)

        im = Image.open(fpath).convert("RGB")
        im = im.resize((thumb_w, thumb_h), Image.Resampling.BILINEAR)
        canvas.paste(im, (x, y))

        fname = os.path.basename(fpath)
        # Attempt to parse frame number from filename
        num_str = "".join([ch for ch in fname if ch.isdigit()])
        frame_num = int(num_str) if num_str else idx

        shot_label = ""
        if shots:
            for s in shots:
                sa = s.get("a", s.get("f0", 0))
                sb = s.get("b", s.get("f1", 999999))
                if sa <= frame_num < sb:
                    shot_label = f"S{s.get('id', '?')} "
                    break

        sec = frame_num / 30.0
        text = f"{shot_label}f{frame_num} ({sec:.2f}s)"

        # Label background
        draw.rectangle([x, y + thumb_h, x + thumb_w, y + thumb_h + label_h], fill="#181824")
        draw.text((x + 6, y + thumb_h + 5), text, fill="#fde047", font=font)
        draw.rectangle([x, y, x + thumb_w, y + thumb_h], outline="#2d2d3d", width=1)

    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    canvas.save(out_path, quality=88)
    print(f"Contact sheet saved: {out_path} [{sheet_w}x{sheet_h}, {n} frames]")

def generate_sheet_from_video(video_path: str, out_path: str, step_frames = 30, cols = 6, shots_file = None):
    with tempfile.TemporaryDirectory() as tmpdir:
        # Extract sampled frames at throttled low CPU (-threads 2)
        cmd = [
            "ffmpeg", "-v", "error", "-y", "-threads", "2",
            "-i", video_path,
            "-vf", f"select=not(mod(n\\,{step_frames}))",
            "-vsync", "vfr",
            os.path.join(tmpdir, "f_%05d.jpg")
        ]
        subprocess.run(cmd, check=True)
        generate_sheet_from_dir(tmpdir, out_path, cols, shots_file)

def main():
    if len(sys.argv) < 3:
        print("Usage: python sheet.py <video.mp4|stills_dir> <out_sheet.jpg> [stepFrames=30] [cols=6] [shots.json]")
        sys.exit(1)

    src = sys.argv[1]
    out = sys.argv[2]
    step = int(sys.argv[3]) if len(sys.argv) > 3 else 30
    cols = int(sys.argv[4]) if len(sys.argv) > 4 else 6
    shots = sys.argv[5] if len(sys.argv) > 5 else None

    if os.path.isdir(src):
        generate_sheet_from_dir(src, out, cols, shots)
    elif os.path.isfile(src):
        generate_sheet_from_video(src, out, step, cols, shots)
    else:
        print(f"Error: input source '{src}' does not exist.")
        sys.exit(1)

if __name__ == "__main__":
    main()
