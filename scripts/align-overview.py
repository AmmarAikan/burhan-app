"""Align the user's exact supplied text; no transcription or voice generation."""
from pathlib import Path
import json
import re
import torch
import whisper
from whisper.timing import find_alignment
from whisper.tokenizer import get_tokenizer

repo = Path(__file__).resolve().parents[1]
root = repo / 'deliverables' / 'overview-3min'
text = (repo / 'docs' / 'OVERVIEW_NARRATION_AR.md').read_text(encoding='utf-8')
parts = re.split(r'^## (.+)$', text, flags=re.M)
chapters = [{'title': parts[i], 'text': parts[i+1].strip().replace('\n',' ')} for i in range(1,len(parts),2)]
windows = [(0,20),(14,35),(31,51.8),(48,75),(72.5,96),(94,114.7),(111,133.7),(130.3,154.154667)]
torch.set_num_threads(6)
model = whisper.load_model('medium', device='cpu')
tokenizer = get_tokenizer(True, language='ar', task='transcribe')
audio = whisper.load_audio(str(root / 'narration-original-copy.m4a'))
output = []
for chapter,(start,end) in zip(chapters,windows):
    chunk = audio[round(start*16000):round(end*16000)]
    mel = whisper.log_mel_spectrogram(whisper.pad_or_trim(chunk), n_mels=model.dims.n_mels)
    words = find_alignment(model, tokenizer, tokenizer.encode(' '+chapter['text']), mel, len(chunk)//160)
    aligned = [{'word': w.word, 'start': round(start+float(w.start),3), 'end': round(start+float(w.end),3), 'probability': float(w.probability)} for w in words]
    assert re.sub(r'\s+','',''.join(w['word'] for w in aligned)) == re.sub(r'\s+','',chapter['text'])
    output.append({**chapter,'window':[start,end],'words':aligned})
    (root/'narration-aligned.json').write_text(json.dumps(output,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({'aligned':chapter['title'],'start':aligned[0]['start'],'end':aligned[-1]['end']},ensure_ascii=False),flush=True)
