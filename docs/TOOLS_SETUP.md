# 🛠️ Tools & Environment Setup

This pipeline requires two separate Python environments, Node.js, ffmpeg, and Chrome. **Do not mix the Python environments** — they have conflicting dependencies.

---

## 1. Python Environments

### Environment A — TTS / Audio / Whisper

**Path:** `C:\Users\Admin\.faceless-shorts\venv\Scripts\python.exe`  
**Used for:** `voice_align.py`, `build_soundtrack.py`, `dsp.py`, `instruments.py`, `sfx_gen.py`

**Packages:**
```
kokoro-onnx       # Kokoro TTS
faster-whisper    # Word-level alignment
scipy             # DSP, FFT, resampling
numpy
soundfile
onnxruntime
```

**Setup (Windows):**
```powershell
# Create venv
python -m venv C:\Users\Admin\.faceless-shorts\venv

# Activate
C:\Users\Admin\.faceless-shorts\venv\Scripts\activate

# Install (use the right index for onnxruntime GPU if you have CUDA)
pip install kokoro-onnx faster-whisper scipy numpy soundfile onnxruntime
```

> ⚠️ **Never import `scipy` from Python 3.12 system Python** — always use this venv for audio work.

---

### Environment B — PIL / QA / Lint

**Path:** `C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe`  
**Used for:** `lint_project.py`, `short_qa.py`

**Packages:**
```
Pillow    # PIL — image inspection
pyloudnorm  # Loudness measurement (EBU R128)
numpy
scipy     # Note: only used here for signal analysis in short_qa, NOT for audio generation
```

**Setup:**
```powershell
# Using system Python 3.12
C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe -m pip install Pillow pyloudnorm numpy scipy
```

---

## 2. Node.js

**Required version:** 20+ (LTS recommended)

**Download:** https://nodejs.org/

**Check:**
```powershell
node --version  # Should print v20.x.x or higher
npm --version
```

**Key packages (installed per-project via `npm install`):**
- `three` — 3D WebGL renderer
- `postprocessing` — Post-processing effects
- `esbuild` — TypeScript bundler
- `typescript`
- `@types/three`

---

## 3. ffmpeg

ffmpeg is used by `capture.mjs` to encode PNG sequences to MP4.

**Download:** https://ffmpeg.org/download.html  
(Windows builds: https://github.com/BtbN/FFmpeg-Builds/releases)

**Install:** Extract and add `ffmpeg/bin/` to your system `PATH`.

**Check:**
```powershell
ffmpeg -version  # Should print ffmpeg version 6.x or higher
```

---

## 4. Chrome (or Chromium)

The capture script uses **headless Chrome** with ANGLE GPU acceleration for WebGL rendering.

**Download:** https://www.google.com/chrome/

**Check** that Chrome is at a standard path:
```
C:\Program Files\Google\Chrome\Application\chrome.exe
```

If Chrome is at a non-standard path, update `tools/capture.mjs`:
```javascript
const CHROME_PATH = 'C:/path/to/chrome.exe';
```

> ⚠️ **Never use Remotion webpack bundles** — each copy writes ~1.3 GB to `%TEMP%`. Use the `esbuild + capture.mjs` approach only.

---

## 5. Git LFS (for video renders)

Video renders (`.mp4`) are excluded from regular git commits due to their size (20–40 MB each).

To include renders with Git LFS:

```powershell
# Install Git LFS
winget install Git.GitLFS
# or download from https://git-lfs.com/

# In repo root
git lfs install
git lfs track "*.mp4"
git add .gitattributes
git commit -m "chore: track MP4s with Git LFS"
```

---

## 6. Quick Sanity Check

Run this after setup to verify everything works:

```powershell
# Node
node --version

# Python A (TTS)
C:\Users\Admin\.faceless-shorts\venv\Scripts\python.exe -c "import kokoro; import whisper; import scipy; print('TTS env OK')"

# Python B (QA)
C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe -c "import PIL; import pyloudnorm; print('QA env OK')"

# ffmpeg
ffmpeg -version | Select-Object -First 1

# Chrome
& "C:\Program Files\Google\Chrome\Application\chrome.exe" --version
```

---

## Environment Summary Table

| Tool | Python Env | Used By |
|------|-----------|---------|
| Kokoro TTS | `.faceless-shorts\venv` | `voice_align.py` |
| faster-whisper | `.faceless-shorts\venv` | `voice_align.py` |
| scipy (audio) | `.faceless-shorts\venv` | `build_soundtrack.py`, `dsp.py` |
| Pillow | Python 3.12 system | `lint_project.py`, `short_qa.py` |
| pyloudnorm | Python 3.12 system | `short_qa.py` |
| esbuild | Node (npm) | `npm run build` |
| Puppeteer/CDP | Node (npm) | `capture.mjs` |
| ffmpeg | System PATH | `capture.mjs` |
| Chrome | System install | `capture.mjs` |
