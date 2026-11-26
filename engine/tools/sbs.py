# Side-by-Side Visual Comparator with Luminance & Contrast Metrics (engine/tools/sbs.py)
# Usage:
#   python engine/tools/sbs.py <ref_still.jpg> <curr_still.jpg> <out_sbs.jpg> [labelA] [labelB]
#   python engine/tools/sbs.py <ref_dir> <curr_dir> <out_dir>
import os
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

def compute_luma_stats(img: Image.Image):
    arr = np.array(img.convert("RGB"), dtype=np.float32) / 255.0
    luma = 0.2126 * arr[:, :, 0] + 0.7152 * arr[:, :, 1] + 0.0722 * arr[:, :, 2]
    mean_luma = float(np.mean(luma))
    std_luma = float(np.std(luma))
    p2 = float(np.percentile(luma, 2))
    p98 = float(np.percentile(luma, 98))
    contrast_ratio = (p98 + 0.05) / (max(0.01, p2) + 0.05)
    return {
        "mean": mean_luma,
        "std": std_luma,
        "p2": p2,
        "p98": p98,
        "contrast": contrast_ratio,
    }

def create_sbs_image(path_a: str, path_b: str, out_path: str, label_a="Reference", label_b="Current"):
    if not os.path.exists(path_a):
        raise FileNotFoundError(f"Image A not found: {path_a}")
    if not os.path.exists(path_b):
        raise FileNotFoundError(f"Image B not found: {path_b}")

    im_a = Image.open(path_a).convert("RGB")
    im_b = Image.open(path_b).convert("RGB")

    # Match heights if different
    target_h = max(im_a.height, im_b.height, 1080)
    w_a = int(round(im_a.width * (target_h / im_a.height)))
    w_b = int(round(im_b.width * (target_h / im_b.height)))
    im_a = im_a.resize((w_a, target_h), Image.Resampling.LANCZOS)
    im_b = im_b.resize((w_b, target_h), Image.Resampling.LANCZOS)

    stats_a = compute_luma_stats(im_a)
    stats_b = compute_luma_stats(im_b)

    top_bar_h = 100
    total_w = w_a + w_b
    total_h = target_h + top_bar_h

    canvas = Image.new("RGB", (total_w, total_h), "#111217")
    draw = ImageDraw.Draw(canvas)

    # Paste images
    canvas.paste(im_a, (0, top_bar_h))
    canvas.paste(im_b, (w_a, top_bar_h))

    # Divider line
    draw.line([(w_a, 0), (w_a, total_h)], fill="#eab308", width=3)

    # Top overlay bar text
    try:
        font_main = ImageFont.truetype("arial.ttf", 26)
        font_sub = ImageFont.truetype("arial.ttf", 20)
    except:
        font_main = ImageFont.load_default()
        font_sub = font_main

    # Left header (A)
    draw.text((20, 16), f"A: {label_a}", fill="#60a5fa", font=font_main)
    draw.text(
        (20, 52),
        f"Luma: {stats_a['mean']:.3f} | Contrast: {stats_a['contrast']:.1f}:1 | Std: {stats_a['std']:.3f}",
        fill="#cbd5e1",
        font=font_sub,
    )

    # Right header (B)
    draw.text((w_a + 20, 16), f"B: {label_b}", fill="#4ade80", font=font_main)
    luma_delta = stats_b['mean'] - stats_a['mean']
    sign = "+" if luma_delta >= 0 else ""
    draw.text(
        (w_a + 20, 52),
        f"Luma: {stats_b['mean']:.3f} ({sign}{luma_delta:.3f}) | Contrast: {stats_b['contrast']:.1f}:1 | Std: {stats_b['std']:.3f}",
        fill="#cbd5e1",
        font=font_sub,
    )

    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    canvas.save(out_path, quality=92)
    print(f"SBS comparison saved: {out_path} [{total_w}x{total_h}]")
    print(f"  {label_a} -> Luma: {stats_a['mean']:.3f}, Contrast: {stats_a['contrast']:.2f}:1")
    print(f"  {label_b} -> Luma: {stats_b['mean']:.3f}, Contrast: {stats_b['contrast']:.2f}:1 (Delta: {luma_delta:+.3f})")

def main():
    if len(sys.argv) < 4:
        print("Usage: python sbs.py <imageA|dirA> <imageB|dirB> <outPath|outDir> [labelA] [labelB]")
        sys.exit(1)

    src_a = sys.argv[1]
    src_b = sys.argv[2]
    out = sys.argv[3]
    lbl_a = sys.argv[4] if len(sys.argv) > 4 else os.path.basename(src_a)
    lbl_b = sys.argv[5] if len(sys.argv) > 5 else os.path.basename(src_b)

    if os.path.isdir(src_a) and os.path.isdir(src_b):
        os.makedirs(out, exist_ok=True)
        files_a = set(os.listdir(src_a))
        files_b = set(os.listdir(src_b))
        common = sorted(list(files_a.intersection(files_b)))
        img_exts = {".jpg", ".jpeg", ".png", ".webp"}
        matched = [f for f in common if os.path.splitext(f)[1].lower() in img_exts]
        if not matched:
            print(f"No matching image filenames found between {src_a} and {src_b}")
            sys.exit(1)
        for f in matched:
            pa = os.path.join(src_a, f)
            pb = os.path.join(src_b, f)
            pout = os.path.join(out, f"sbs_{f}")
            create_sbs_image(pa, pb, pout, f"{lbl_a}/{f}", f"{lbl_b}/{f}")
    else:
        create_sbs_image(src_a, src_b, out, lbl_a, lbl_b)

if __name__ == "__main__":
    main()
