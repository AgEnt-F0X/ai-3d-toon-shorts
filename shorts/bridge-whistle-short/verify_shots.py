import os, sys
from PIL import Image
import numpy as np

p = 'shorts/bridge-whistle-short/review'

def inspect_img(name, file_path):
    im = Image.open(file_path)
    arr = np.array(im)
    print(f"=== {name} ({file_path}) ===")
    print(f"  Dimensions: {im.size}")
    print(f"  Mean RGB: {arr.mean(axis=(0,1)).round(2)}")
    # Upper half vs lower half
    h, w, _ = arr.shape
    top = arr[:h//3, :, :]
    mid = arr[h//3:2*h//3, :, :]
    bot = arr[2*h//3:, :, :]
    print(f"  Top mean RGB: {top.mean(axis=(0,1)).round(1)}")
    print(f"  Mid mean RGB: {mid.mean(axis=(0,1)).round(1)}")
    print(f"  Bot mean RGB: {bot.mean(axis=(0,1)).round(1)}")

print("Checking shot keyframes...")
inspect_img("Shot 1 (fix_0010)", os.path.join(p, "fix_0010.jpg"))
inspect_img("Shot 2 (fix_0120)", os.path.join(p, "fix_0120.jpg"))
inspect_img("Shot 3 (shot0290)", os.path.join(p, "shot0290.jpg"))
inspect_img("Shot 4 (fix_0340)", os.path.join(p, "fix_0340.jpg"))
inspect_img("Shot 5 snap (fix_0480)", os.path.join(p, "fix_0480.jpg"))
inspect_img("Shot 5 water (fix_0560)", os.path.join(p, "fix_0560.jpg"))
inspect_img("Shot 6 park (shot0640)", os.path.join(p, "shot0640.jpg"))
inspect_img("Shot 7 sign (shot0775)", os.path.join(p, "shot0775.jpg"))
inspect_img("Shot 8 loop (shot0945)", os.path.join(p, "shot0945.jpg"))
