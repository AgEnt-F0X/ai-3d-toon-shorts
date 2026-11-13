# 📺 Video Renders

The rendered MP4 files are **not stored in this git repository** because they are too large (20–40 MB each) for standard git history.

---

## Rendered Shorts

### 🐑 The Sheep That Tested The Sky
- **File:** `balloon-sheep-short.mp4`
- **Size:** ~19.4 MB
- **Specs:** 1080×1920, 30fps, 22.87s, 686 frames
- **Made by:** Antigravity Gemini (Google DeepMind) · November 2026
- **Local path:** `shorts/balloon-sheep-short/renders/balloon-sheep-short.mp4`

### 🏛️ The Pillars That Hold Up Nothing
- **File:** `wren-pillars.mp4`
- **Size:** ~36.4 MB
- **Specs:** 1080×1920, 30fps
- **Made by:** Traycer Carbon (Google Gemini) · November 2026
- **Local path:** `shorts/wren-pillars-short/renders/wren-pillars.mp4`
- **Also available as:** `The-Pillars-That-Hold-Up-Nothing.mp4` (root-level copy)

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
