import os
from PIL import Image

p = 'shorts/bridge-whistle-short/review'
files = [
    'fix_0010.jpg',
    'fix_0120.jpg',
    'fix_0240.jpg',
    'fix_0340.jpg',
    'fix_0480.jpg',
    'fix_0560.jpg',
    'fix_0720.jpg',
    'fix_0880.jpg',
    'fix_0945.jpg',
    'fix_1000.jpg'
]

for f in files:
    full_path = os.path.join(p, f)
    if os.path.exists(full_path):
        im = Image.open(full_path)
        sz = os.path.getsize(full_path)
        print(f'{f}: {im.size}, {sz} bytes')
    else:
        print(f'{f}: MISSING')
