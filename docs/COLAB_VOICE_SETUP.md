# Google Colab GPU Voiceover Setup (VoiceStudio & OmniVoice)

> **$0 Unlimited Neural Text-to-Speech & Voice Cloning on Free Cloud GPU**  
> Enables any AI agent (Antigravity, Gemini, Claude Code) or human developer to generate studio-grade AI voiceovers using free Google Colab T4 GPU compute without paying for ElevenLabs or running heavy models locally.

---

## 1. Architecture Overview

```
┌─────────────────────────────────┐                 ┌──────────────────────────────────────┐
│       Local Workstation         │                 │         Google Colab (Free T4)       │
│                                 │                 │                                      │
│  • Antigravity Chat / Agent     │                 │  • NVIDIA T4 GPU (16 GB VRAM)        │
│  • tools/voice_align.py         │──(HTTP POST)───►│  • VoiceStudio FastAPI (port 3900)  │
│  • script.json lines + emotions │                 │  • OmniVoice / CosyVoice / F5-TTS   │
│                                 │◄──(voice.wav)───│  • Cloudflare Tunnel (trycloudflare) │
│  • data/voice.wav generated!    │                 │                                      │
└─────────────────────────────────┘                 └──────────────────────────────────────┘
```

* **Cost:** $0.00 (uses Google's free T4 GPU tier).
* **Speed:** 3–5 seconds per sentence on T4 GPU.
* **API Standard:** OpenAI-compatible `POST /v1/audio/speech`.
* **Zero Local GPU Overhead:** Your local PC only receives the final high-quality `.wav` file.

---

## 2. 1-Click Google Colab Notebook

You can open the ready-to-use notebook located in this repository:
👉 [notebooks/VoiceStudio_Colab_TTS.ipynb](file:///c:/Users/Admin/Videos/faceless-shorts-skill/notebooks/VoiceStudio_Colab_TTS.ipynb)

Or upload it directly to Google Colab:
1. Open [Google Colab](https://colab.research.google.com).
2. Click **File $\rightarrow$ Upload notebook**, and select `notebooks/VoiceStudio_Colab_TTS.ipynb`.
3. Set runtime to **T4 GPU** (`Runtime -> Change runtime type -> T4 GPU`).
4. Click **Run all**.

---

## 3. Manual Copy-Paste Launch Script

If you are in a blank Google Colab scratchpad, run this single cell:

```python
# ==============================================================================
# VoiceStudio Google Colab GPU Headless Server (Free Cloudflare Tunnel)
# ==============================================================================

# 1. Clean up old processes
!fuser -k 3900/tcp 2>/dev/null || true

# 2. Clone repository
!if [ ! -d "/content/app" ]; then git clone https://github.com/debpalash/VoiceStudio.git /content/app; fi
%cd /content/app

# 3. Install dependencies
!pip install -q uv pycloudflared requests soundfile

# 4. Set environment
import os, subprocess, time, json, urllib.request
os.environ["PYTHONPATH"] = "backend"
os.environ["OMNIVOICE_ALLOWED_HOSTS"] = "*"
os.environ["OMNIVOICE_SERVER_MODE"] = "1"
os.environ["OMNIVOICE_API_KEY"] = "colab_voice"

# 5. Start VoiceStudio FastAPI server on port 3900
print("Starting VoiceStudio server...")
with open("server.log", "w") as log:
    proc = subprocess.Popen(
        ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "3900"],
        stdout=log,
        stderr=log,
        env=dict(
            os.environ,
            PYTHONPATH="backend",
            OMNIVOICE_ALLOWED_HOSTS="*",
            OMNIVOICE_SERVER_MODE="1",
            OMNIVOICE_API_KEY="colab_voice"
        )
    )

time.sleep(8)

# 6. Auto-accept model licenses on local loopback
auth = {"Content-Type": "application/json", "Authorization": "Bearer colab_voice"}
for repo, fp in [
    ("k2-fsa/OmniVoice", "v2:d938ea928581624d5732507057d8530320f638ac61426165cbd5abe67be5c9bc"),
    ("eustlb/higgs-audio-v2-tokenizer", "v2:6b442e435fd392f7726e7c44a30da71bba23adecaabe4c8da725cb30579ecff1")
]:
    try:
        req = urllib.request.Request(
            "http://127.0.0.1:3900/models/licenses/accept",
            data=json.dumps({"repo_id": repo, "fingerprint": fp, "accepted": True}).encode(),
            headers=auth
        )
        urllib.request.urlopen(req, timeout=5)
        print(f"License accepted for {repo}")
    except Exception as e:
        print(f"License check note: {e}")

# 7. Start Cloudflare Tunnel
from pycloudflared import try_cloudflare
tunnel = try_cloudflare(port=3900)
tunnel_url = tunnel.tunnel

print("\n" + "="*72)
print("🎉 COLAB GPU VOICESTUDIO IS LIVE & READY!")
print(f"Tunnel URL:  {tunnel_url}")
print("API Key:     colab_voice")
print("="*72)
print(f"\nAdd to your local project's .env:")
print(f"COLAB_VOICE_URL={tunnel_url}")
print("COLAB_VOICE_KEY=colab_voice\n")
```

---

## 4. Connecting Your Local Project

1. Copy the printed `Tunnel URL` (e.g. `https://random-words.trycloudflare.com`).
2. Add or update `.env` in your project root or short project:
   ```env
   COLAB_VOICE_URL=https://random-words.trycloudflare.com
   COLAB_VOICE_KEY=colab_voice
   ```
3. Run `voice_align.py`:
   ```bash
   C:\Users\Admin\.faceless-shorts\venv\Scripts\python.exe tools/voice_align.py
   ```
   The script will automatically detect `COLAB_VOICE_URL`, synthesize all script lines on your Colab GPU, perform faster-whisper alignment locally, and produce `data/voice.wav`, `data/words.json`, and `data/voice_env.json`!

---

## 5. How Any AI Agent Can Use This

When an AI agent (such as Antigravity Gemini or Claude Code) is asked to generate voiceover:
1. Check if `COLAB_VOICE_URL` is defined in `.env`.
2. If defined, send HTTP POST requests to `{COLAB_VOICE_URL}/v1/audio/speech`:
   ```json
   {
     "input": "In September 1752, the British government erased eleven days from history.",
     "model": "omnivoice",
     "response_format": "wav",
     "speed": 1.0
   }
   ```
   Headers:
   ```http
   Content-Type: application/json
   Authorization: Bearer colab_voice
   User-Agent: Mozilla/5.0
   ```
3. Save the binary stream directly to `data/voice.wav`.
4. If `COLAB_VOICE_URL` is unavailable or offline, fall back automatically to local `kokoro-onnx`.

---

## 6. Troubleshooting Common Issues

| Error | Root Cause | Fix |
|---|---|---|
| `HTTP Error 503 Service Unavailable` | Uvicorn hasn't finished booting or port 3900 was blocked. | Run `!fuser -k 3900/tcp` before launching Uvicorn, and ensure `PYTHONPATH=backend` is exported. |
| `HTTP Error 403: unrecognized host name` | VoiceStudio security filter blocked external domain. | Set `os.environ["OMNIVOICE_ALLOWED_HOSTS"] = "*"` before starting Uvicorn. |
| `HTTP Error 403: authenticated consumer required` | Missing API key header on Cloudflare tunnel requests. | Pass `Authorization: Bearer colab_voice` in the request headers. |
| `HTTP Error 403: model_licence_required` | OmniVoice model license hasn't been acknowledged. | Run the auto-accept loop in Step 3 via loopback `http://127.0.0.1:3900/models/licenses/accept`. |
