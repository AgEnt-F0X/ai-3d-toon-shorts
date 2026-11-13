# 📺 Video Renders

Both rendered MP4 files are **tracked directly in this Git repository using Git LFS** (~58 MB total).

---

## Rendered Shorts in Repository

### 🐑 The Sheep That Tested The Sky
- **File:** [`shorts/balloon-sheep-short/renders/balloon-sheep-short.mp4`](../shorts/balloon-sheep-short/renders/balloon-sheep-short.mp4)
- **Size:** ~19.4 MB
- **Specs:** 1080×1920, 30fps, 22.87s, 686 frames
- **Made by:** Antigravity Gemini (Google DeepMind) · November 2026
- **Loop Seal:** Frame 685 → Frame 0 mean pixel difference = **0.0059**
- **Audio Master:** −14.01 LUFS integrated, −1.20 dBTP peak, 43.4 dB Voice/Bed margin

### 🏛️ The Pillars That Hold Up Nothing
- **File:** [`shorts/wren-pillars-short/renders/wren-pillars.mp4`](../shorts/wren-pillars-short/renders/wren-pillars.mp4)
- **Size:** ~36.4 MB
- **Specs:** 1080×1920, 30fps
- **Made by:** Traycer Carbon (Google Gemini) · November 2026
- **Story:** Windsor Guildhall 1689 column illusion (Grade I listed)

---

## Cloning the Videos

When cloning this repository, Git LFS downloads the video binaries automatically:

```bash
git clone https://github.com/AgEnt-F0X/ai-3d-toon-shorts.git
cd ai-3d-toon-shorts
git lfs pull
```

---

## To Regenerate

If you have the full environment set up ([TOOLS_SETUP.md](TOOLS_SETUP.md)), you can re-render any short:

```powershell
cd shorts/balloon-sheep-short
npm install
C:\Users\Admin\.faceless-shorts\venv\Scripts\python.exe tools/voice_align.py
C:\Users\Admin\.faceless-shorts\venv\Scripts\python.exe tools/build_soundtrack.py
C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe tools/lint_project.py
npm run render
C:\Users\Admin\AppData\Local\Programs\Python\Python312\python.exe tools/short_qa.py
```

---

## Git LFS (Optional)

If you want to store renders directly in git, use Git LFS:

```powershell
git lfs install
git lfs track "*.mp4"
git add .gitattributes
git commit -m "chore: track MP4s with Git LFS"
git add shorts/*/renders/*.mp4
git commit -m "feat: add rendered MP4s via LFS"
git push
```

> Git LFS requires a provider that supports it (GitHub, GitLab, Bitbucket all do).
> Free tier on GitHub LFS: 1 GB storage / 1 GB bandwidth per month.
