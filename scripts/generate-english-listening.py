"""Offline-only generator. Requires piper-tts 1.8.0 and the documented voice model."""
import argparse
from pathlib import Path
import subprocess
import sys
import tempfile

parser = argparse.ArgumentParser()
parser.add_argument('--model', required=True)
parser.add_argument('--ffmpeg', required=True)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
source = (root / 'assets/english-four/listening-source.txt').read_text(encoding='utf-8').strip()
# Verbalize the same identifier as individual letters/digits; no facts are added.
spoken = source.replace('RW-2048', 'R W two zero four eight')
with tempfile.TemporaryDirectory(prefix='burhan-tts-') as tmp:
    text, wav = Path(tmp) / 'input.txt', Path(tmp) / 'voice.wav'
    text.write_text(spoken, encoding='utf-8')
    subprocess.run([sys.executable, '-m', 'piper', '-m', args.model, '-i', str(text), '-f', str(wav), '--length-scale', '1.25', '--sentence-silence', '0.35'], check=True)
    subprocess.run([args.ffmpeg, '-y', '-hide_banner', '-loglevel', 'error', '-i', str(wav), '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '44100', '-ac', '1', '-b:a', '96k', '-map_metadata', '-1', str(root / 'assets/english-four/listening-v2.mp3')], check=True)
