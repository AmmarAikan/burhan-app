"""Edit actual MCP screen recordings around the unchanged human narration."""
from pathlib import Path
import hashlib
import json
import shutil
import os
import subprocess
from fontTools.ttLib import TTFont

repo = Path(__file__).resolve().parents[1]
root = repo / 'deliverables' / 'overview-3min'
probe = Path(shutil.which('ffprobe'))
ffmpeg = probe.with_name('ffmpeg.exe') if probe.suffix == '.exe' else probe.with_name('ffmpeg')
capture = json.loads((root / 'capture.json').read_text(encoding='utf-8'))
edit = json.loads((root / 'edit.json').read_text(encoding='utf-8'))
shots = {s['name']: s for s in capture['shots']}
fps = 30
(root / 'encoded').mkdir(exist_ok=True)
(root / 'fonts').mkdir(exist_ok=True)
for weight in [400, 600]:
    source = repo / 'node_modules' / '@fontsource' / 'ibm-plex-sans-arabic' / 'files' / f'ibm-plex-sans-arabic-arabic-{weight}-normal.woff'
    font = TTFont(source)
    font.flavor = None
    font.save(root / 'fonts' / f'burhan-arabic-{weight}.ttf')

def run(args):
    subprocess.run([str(ffmpeg), '-hide_banner', '-loglevel', 'error', '-y', *args], cwd=root, check=True)

def stamp(t):
    total = round(t * 100)
    return f'{total//360000}:{total//6000%60:02}:{total//100%60:02}.{total%100:02}'

ass = '''[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2
ScaledBorderAndShadow: yes
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Chapter,IBM Plex Sans Arabic,27,&H00596B19,&H00596B19,&H00FFFFFF,&H00000000,0,0,0,0,100,100,0,0,1,0,0,9,160,160,14,1
Style: Brand,Arial,26,&H00372B18,&H00372B18,&H00FFFFFF,&H00000000,-1,0,0,0,100,100,0,0,1,0,0,7,160,160,14,1
Style: Note,IBM Plex Sans Arabic,21,&H007D7160,&H007D7160,&H00FFFFFF,&H00000000,0,0,0,0,100,100,0,0,1,0,0,3,160,160,10,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
'''
total = edit['durationFrames'] / fps
ass += f'Dialogue: 0,0:00:00.00,{stamp(total)},Brand,,0,0,0,,BURHAN 2.0\n'
for chapter in edit['chapters']:
    if chapter.get('note'):
        ass += f"Dialogue: 0,{stamp(chapter['start'])},{stamp(chapter.get('noteEnd',chapter['end']))},Note,,0,0,0,,{{\\an9\\pos(1760,18)}}{chapter['note']}\n"
ass += f'Dialogue: 0,{stamp(total-7)},{stamp(total)},Brand,,0,0,0,,{{\\an9\\pos(1760,18)\\fs26}}burhan-app-jade.vercel.app\n'
(root / 'editorial.ass').write_text(ass, encoding='utf-8-sig')

chapter_files = []
transition_frames = 10
for index, chapter in enumerate(edit['chapters']):
    if index < int(os.environ.get('OVERVIEW_REENCODE_CHAPTER','0')):
        existing=f'encoded/chapter-{index:02}.mp4'
        assert (root/existing).is_file()
        chapter_files.append(existing)
        continue
    clips = []
    for j, cut in enumerate(chapter['cuts']):
        shot = shots[cut['shot']]
        source = capture['sources'][shot.get('source', 'main')]
        desired_frames = cut['frames'] + (transition_frames if j == len(chapter['cuts'])-1 and index < len(edit['chapters'])-1 else 0)
        duration = desired_frames / fps
        # Leave a small settle margin; retain the actual typing/click/scroll.
        start = shot['start'] + 0.18
        raw_duration = max(.25, shot['end'] - start - .08)
        speed = min(1, duration / raw_duration)
        filters = f'trim=duration={raw_duration},setpts={speed}*(PTS-STARTPTS),scale=1600:900:flags=lanczos,pad=1920:1080:160:64:color=0xf7f8fa'
        # Cosmetic development indicator sits in the otherwise empty outer margin.
        filters += ',drawbox=x=176:y=890:w=65:h=70:color=0xf7f8fa:t=fill'
        filters += f',fps={fps},tpad=stop_mode=clone:stop_duration={duration},trim=end_frame={desired_frames},setsar=1'
        name = f'encoded/clip-{index:02}-{j:02}.mp4'
        run(['-ss', str(start), '-i', source, '-vf', filters, '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '21', '-threads', '4', '-pix_fmt', 'yuv420p', '-video_track_timescale', '30000', name])
        clips.append(name)
    listing = f'encoded/chapter-{index:02}.txt'
    (root / listing).write_text(''.join(f"file '{Path(n).name}'\n" for n in clips), encoding='utf-8')
    chapter_name = f'encoded/chapter-{index:02}.mp4'
    run(['-f', 'concat', '-safe', '0', '-i', listing, '-c', 'copy', chapter_name])
    chapter_files.append(chapter_name)
    print(json.dumps({'chapterEncoded': chapter['title'], 'start': chapter['start'], 'end': chapter['end']}, ensure_ascii=False), flush=True)

inputs = []
for name in chapter_files:
    inputs += ['-i', name]
inputs += ['-i', 'narration-original-copy.m4a']
parts = [f'[{i}:v]settb=AVTB,setpts=PTS-STARTPTS[v{i}]' for i in range(len(chapter_files))]
last = 'v0'
for i in range(1, len(chapter_files)):
    new = f'join{i}'
    parts.append(f'[{last}][v{i}]xfade=transition=fade:duration={transition_frames/fps}:offset={edit["chapters"][i]["start"]}[{new}]')
    last = new
parts.append(f"[{last}]ass=editorial.ass:fontsdir=fonts,trim=end_frame={edit['durationFrames']},format=yuv420p[final]")
output = repo / 'public' / 'burhan-overview-narrated.mp4'
# Copy the original AAC packets: no time stretch, resampling, added silence,
# synthetic voice, music, or separately published source audio.
run([*inputs, '-filter_complex_threads', '1', '-filter_complex', ';'.join(parts), '-map', '[final]', '-map', f'{len(chapter_files)}:a:0', '-c:v', 'libx264', '-preset', 'fast', '-crf', '21', '-threads', '6', '-c:a', 'copy', '-map_metadata', '-1', '-movflags', '+faststart', '-t', str(total), str(output)])
run(['-ss', '3', '-i', str(output), '-frames:v', '1', '-q:v', '2', str(repo / 'public' / 'burhan-overview-poster.jpg')])
metadata = json.loads(subprocess.check_output([str(probe), '-v', 'error', '-show_streams', '-show_format', '-of', 'json', str(output)], encoding='utf-8'))
manifest = {'file': 'public/burhan-overview-narrated.mp4', 'bytes': output.stat().st_size, 'sha256': hashlib.sha256(output.read_bytes()).hexdigest(), 'duration': float(metadata['format']['duration']), 'streams': [{k:s[k] for k in ['codec_type','codec_name','width','height','duration','sample_rate','channels'] if k in s} for s in metadata['streams']], 'voice': 'User-recorded human narration; source AAC copied unchanged; no speed/pitch processing', 'sourceAudioSha256': hashlib.sha256((root/'narration-original-copy.m4a').read_bytes()).hexdigest(), 'screenCapture': 'Actual local app at 6f0b406, Playwright MCP, synthetic attempts, Firebase Emulator account only', 'liveGoogleOAuth': False, 'liveGemini': False, 'chapters': edit['chapters']}
(repo / 'docs' / 'OVERVIEW_VIDEO_VERIFICATION.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
print(json.dumps({'finished': True, 'duration': manifest['duration'], 'bytes': manifest['bytes']}), flush=True)
