"""Create cuts/captions from the user's exact text and acoustic word alignment."""
from pathlib import Path
import json
import math
import re
import textwrap

repo = Path(__file__).resolve().parents[1]
root = repo / 'deliverables' / 'overview-3min'
aligned = json.loads((root/'narration-aligned.json').read_text(encoding='utf-8'))
capture = json.loads((root/'capture.json').read_text(encoding='utf-8'))
fps = 30
total_frames = math.ceil(154.154667*fps)
lexical = lambda w: bool(re.search(r'\w',w['word']))
boundaries = [0.0]
for i in range(1,len(aligned)):
    previous_end = [w for w in aligned[i-1]['words'] if lexical(w)][-1]['end']
    first = aligned[i]['words'][0]
    boundaries.append(round(max(previous_end,first['end']-.4)*fps)/fps)
boundaries.append(total_frames/fps)

for i,c in enumerate(aligned):
    c['words'][0]['start'] = max(boundaries[i],c['words'][0]['end']-.4)
    prior = boundaries[i]
    for w in c['words']:
        if not lexical(w):
            w['start']=w['end']=prior
        else:
            w['start']=max(boundaries[i],min(w['start'],boundaries[i+1]-.01))
            w['end']=max(w['start'],min(w['end'],boundaries[i+1]))
            prior=w['end']

def when(chapter, phrase):
    words=aligned[chapter]['words']
    all_text=''.join(w['word'] for w in words)
    position=all_text.index(phrase)
    size=0
    for w in words:
        size+=len(w['word'])
        if size>position:
            return w['start']
    raise ValueError(phrase)

def stamp(t):
    ms=round(t*1000)
    return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02}.{ms%1000:03}'

# No generated words: every visible subtitle comes from the user-confirmed text.
cues=[]
for i,chapter in enumerate(aligned):
    group=[]
    for w in chapter['words']:
        combined=''.join(x['word'] for x in group)+w['word']
        if group and lexical(w) and (len(combined.strip())>82 or w['end']-group[0]['start']>5.3):
            cues.append({'start':group[0]['start'],'end':max(x['end'] for x in group),'text':''.join(x['word'] for x in group).strip()})
            group=[]
        group.append(w)
    if group:
        cues.append({'start':group[0]['start'],'end':max(x['end'] for x in group),'text':''.join(x['word'] for x in group).strip()})
for i,c in enumerate(cues):
    c['end']=min(c['end']+.06,cues[i+1]['start']-.015 if i+1<len(cues) else 154.154667)
    c['end']=max(c['start']+.08,c['end'])
assert all(cues[i]['end']<=cues[i+1]['start'] for i in range(len(cues)-1))
assert re.sub(r'\s+','',' '.join(c['text'] for c in cues))==re.sub(r'\s+','',' '.join(c['text'] for c in aligned))
vtt='WEBVTT\n\n'
for i,c in enumerate(cues):
    lines=textwrap.wrap(c['text'],width=43,break_long_words=False,break_on_hyphens=False)
    vtt+=f"{i+1}\n{stamp(c['start'])} --> {stamp(c['end'])} line:91% position:50% align:center\n"+'\n'.join(lines)+'\n\n'
(repo/'public'/'burhan-overview-ar.vtt').write_text(vtt,encoding='utf-8')
(root/'narration-verified-cues.json').write_text(json.dumps(cues,ensure_ascii=False,indent=2),encoding='utf-8')

# These two moments already exist between recorded actions; no UI retake.
capture['shots']=[s for s in capture['shots'] if not s['name'].startswith(('29-','30-'))]
capture['shots'] += [
    {'name':'29-web-revised','start':66.65,'end':67.15,'source':'main','route':'/tracks/web-development/tasks/registration','timingReference':'raw timestamps reviewed from actual frames'},
    {'name':'30-web-report','start':67.45,'end':68.0,'source':'main','route':'/tracks/web-development/tasks/registration','timingReference':'raw timestamps reviewed from actual frames'},
]
(root/'capture.json').write_text(json.dumps(capture,ensure_ascii=False,indent=2),encoding='utf-8')

plans=[
    [('01-home',boundaries[0]),('02-home-value',8)],
    [('03-problem',boundaries[1]),('04-evidence-preview',24)],
    [('05-tracks-ready',boundaries[2]),('06-tracks-four',when(2,'اليوم توجد')),('07-tracks-planned',when(2,'وهناك مسارات'))],
    [('08-marketing-first',boundaries[3]),('09-marketing-event',when(3,'بعد تثبيت')),('10-marketing-revision',when(3,'عليه إعادة')),('11-marketing-question',when(3,'وقد يطرح')),('12-marketing-report',boundaries[4]-1.6)],
    [('13-web-editor',boundaries[4]),('14-web-checks',when(4,'ويفحص المتطلبات')),('15-web-mobile-event',when(4,'بعد النسخة الأولى')),('29-web-revised',when(4,'فيعدل التصميم')),('30-web-report',when(4,'يحتفظ بُرهان'))],
    [('16-english-first',boundaries[5]),('17-english-event',when(5,'ثم تتغير المعلومات')),('18-english-revision',when(5,'فيعيد صياغة')),('19-english-report',when(5,'يفحص النظام'))],
    [('20-data-source',boundaries[6]),('21-data-first',when(6,'ويحسب صافي')),('22-data-correction',when(6,'عند تصحيح')),('23-data-report',when(6,'ويقارن الأولويات'))],
    [('24-account-signin',boundaries[7]),('25-account-consent',when(7,'وحفظ المحاولات')),('26-account-saved',when(7,'واستعادتها')),('27-account-json',when(7,'ومراجعة تقرير')),('04-evidence-preview',when(7,'لكن بُرهان')),('28-closing',when(7,'بُرهان: مهاراتك'))],
]
chapters=[]
for i,plan in enumerate(plans):
    cuts=[]
    for j,(shot,start) in enumerate(plan):
        end=plan[j+1][1] if j+1<len(plan) else boundaries[i+1]
        frames=round(end*fps)-round(start*fps)
        assert frames>0,(shot,start,end)
        cuts.append({'shot':shot,'frames':frames,'start':round(start*fps)/fps,'end':round(end*fps)/fps})
    chapter={'title':aligned[i]['title'],'start':boundaries[i],'end':boundaries[i+1],'cuts':cuts}
    if i==7:
        chapter['note']='حساب اختبار محلي · Firebase Emulator'
        chapter['noteEnd']=when(7,'لكن بُرهان')
    chapters.append(chapter)
assert sum(c['frames'] for ch in chapters for c in ch['cuts'])==total_frames
edit={'durationFrames':total_frames,'chapters':chapters,'subtitles':{'source':'Exact user-supplied transcript, acoustic alignment only','cues':len(cues),'wordGeneration':False}}
(root/'edit.json').write_text(json.dumps(edit,ensure_ascii=False,indent=2),encoding='utf-8')
display=lambda t: f'{int(t)//60:02}:{int(t)%60:02}'
(root/'chapters-display.json').write_text(json.dumps([{'title':c['title'],'start':display(c['start']),'end':display(c['end'])} for c in chapters],ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
md='# بُرهان 2.0 — مخطط الفيديو النهائي\n\nالصوت البشري هو المرجع؛ لا تسريع أو إبطاء أو صمت مضاف. أسماء المشاهد وتوقيتاتها إرشادات للمونتاج فقط ولا تظهر فوق الفيديو.\n\n| البداية | النهاية | المشهد |\n|---|---|---|\n'
md+=''.join(f"| {stamp(c['start'])} | {stamp(c['end'])} | {c['title']} |\n" for c in chapters)
md+='\nالترجمة من النص الحرفي الذي أكده صاحب التسجيل، بمحاذاة صوتية محلية دون إعادة توليد الكلمات. مشهد الحساب اختبار محلي في Firebase Emulator، وسؤال المتابعة المعروض بديل معلن؛ لا تسجيل Google أو Gemini حيًا جديدًا.\n'
(repo/'docs/OVERVIEW_TIMELINE_AR.md').write_text(md,encoding='utf-8')
print(json.dumps({'duration':total_frames/fps,'cues':len(cues),'chapters':[(c['title'],c['start'],c['end']) for c in chapters]},ensure_ascii=False))
