"""Encode the real browser recording for fast, broadly supported web playback.

Optional media-preparation dependency only: python -m pip install imageio-ffmpeg.
This is not an application/runtime dependency and never reads environment secrets.
"""
from pathlib import Path
import hashlib
import json
import subprocess
import imageio_ffmpeg

root = Path(__file__).resolve().parents[1]
original = root / "deliverables" / "burhan-demo-original.webm"
target = root / "public" / "burhan-demo.mp4"
poster = root / "public" / "burhan-demo-poster.jpg"
manifest = root / "docs" / "DEMO_VERIFICATION.json"
evidence = json.loads(manifest.read_text(encoding="utf-8"))
original_hash = hashlib.sha256(original.read_bytes()).hexdigest()
if original_hash != evidence.get("originalSha256", evidence["sha256"]):
    raise RuntimeError("The source recording does not match its verification record")
ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
subprocess.run([ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-i", str(original),
                "-c:v", "libx264", "-preset", "fast", "-crf", "24", "-r", "15",
                "-pix_fmt", "yuv420p", "-an", "-movflags", "+faststart", str(target)], check=True)
subprocess.run([ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-ss", "50", "-i", str(target),
                "-frames:v", "1", "-q:v", "3", str(poster)], check=True)
frames, duration = imageio_ffmpeg.count_frames_and_secs(str(target))
data = target.read_bytes()
evidence.update({"originalOutput": "deliverables/burhan-demo-original.webm", "originalSha256": original_hash,
                 "output": "public/burhan-demo.mp4", "encoding": "H.264, yuv420p, 15 fps, faststart; silent",
                 "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest(),
                 "durationSeconds": duration, "frames": frames, "poster": "public/burhan-demo-poster.jpg"})
manifest.write_text(json.dumps(evidence, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(json.dumps({"ok": True, "bytes": len(data), "durationSeconds": duration, "sha256": evidence["sha256"]}))
