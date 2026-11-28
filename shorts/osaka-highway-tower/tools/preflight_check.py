"""Workspace-friendly wrapper: python tools/preflight_check.py (runs the JS gate)."""
import subprocess, sys
from pathlib import Path
root = Path(__file__).resolve().parent.parent
subprocess.run(["node", str(root / "dist/preflight.mjs")], check=True)
