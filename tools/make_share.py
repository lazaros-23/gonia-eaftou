#!/usr/bin/env python3
"""Make each poem's own page and its share images. Run again after changing poems.js:  python3 tools/make_share.py
Only some poems:  python3 tools/make_share.py porta ptsd
Needs Google Chrome, node and Pillow (pip install pillow)."""
import html, json, pathlib, re, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = 'https://gonia.aipaschalidis.com/'
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
poems = json.loads(subprocess.check_output(['node', '-e', 'global.window={};require("./poems.js");console.log(JSON.stringify(window.POEMS))'], cwd=ROOT))
if sys.argv[1:]: poems = [p for p in poems if p['slug'] in sys.argv[1:]]
# name: width, height, space left free at the top and bottom, side margin, largest and smallest type
SIZES = {'post': (1080, 1350, 120, 210, 96, 60, 38), 'story': (1080, 1920, 290, 400, 96, 62, 40), 'link': (1200, 630, 64, 118, 90, 50, 30)}

CARD = r'''<!DOCTYPE html><html lang="el"><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;1,400;1,500&family=GFS+Didot&display=block">
<style>*{box-sizing:border-box}body{margin:0;background:#000}
.card{contain:strict;position:relative;width:%(w)dpx;height:%(h)dpx;overflow:hidden}
.wall{position:absolute;inset:0;font:italic 40px/1.5 "EB Garamond"}
.dark{background:radial-gradient(circle at 8%% 30%%,#1d1a1b,#000 70%%);color:#f1ede6;clip-path:inset(0 50%% 0 0)}
.pale{background:linear-gradient(90deg,#0000 50%%,#0003 50%%,#0002 54%%,#0001 62%%,#0000 76%%),radial-gradient(circle at 84%% 20%%,#fffaf0c0,#fffaf000 58%%),linear-gradient(168deg,#dcd7d1,#c4beb8 55%%,#a39b97);color:#141315;clip-path:inset(0 0 0 50%%)}
.text{position:absolute;left:%(m)dpx;right:%(m)dpx;top:%(t)dpx;height:%(box)dpx;display:flex;flex-direction:column;justify-content:center}
h1{font:400 1.45em/1.15 "GFS Didot";margin:0 0 .85em}p{margin:0}b{font-style:normal;font-weight:400}span{display:block;text-wrap:pretty;min-height:1.5em;padding-left:1.1em;text-indent:-1.1em}
.foot{position:absolute;left:%(m)dpx;right:%(m)dpx;bottom:%(f)dpx;font:400 %(s)dpx/1.4 "EB Garamond"}
.foot i{display:block}
</style><body><script>
const D=%(data)s,W=%(w)d,BIG=%(big)d,MIN=%(small)d,esc=s=>s.replace(/[&<>]/g,c=>'&#'+c.charCodeAt()+';');
document.fonts.load('italic 40px "EB Garamond"','Γωά').then(()=>document.fonts.load('40px "EB Garamond"','Γωά')).then(()=>document.fonts.load('40px "GFS Didot"','Γωά')).then(()=>{
 for(const p of D){
  const c=document.createElement('div');c.className='card';document.body.append(c);
  const all=p.text.split('\n');
  const put=(a,z)=>{c.innerHTML=['dark','pale'].map(k=>`<div class="wall ${k}"><div class="text" style="font-size:${z}px"><div><h1>${esc(p.title)}</h1><p>${a.map(l=>`<span>${esc(l).replace(/_([^_]+)_/g,'<b>$1</b>')}</span>`).join('')}</p></div></div><div class="foot">Α.Ι. Πασχαλίδης, <em>Γωνιά εαυτού</em><i>${a.length<all.length?'Ολόκληρο το ποίημα: ':''}%(host)s${p.slug}</i></div></div>`).join('');
   const t=c.querySelector('.text');return t.firstChild.offsetHeight<=t.clientHeight};
  // The whole poem if it fits; otherwise it stops at the end of a stanza, then of a sentence, then of a line.
  const by=f=>all.map((l,i)=>i+1).filter(n=>n<all.length&&all[n-1].trim()&&f(n)).reverse();
  const whole=()=>[...c.querySelectorAll('.dark span')].every(x=>x.offsetHeight<parseFloat(getComputedStyle(x).fontSize)*2);
  const fit=n=>{for(let z=BIG;z>=MIN+6;z-=2)if(put(all.slice(0,n),z)&&whole())return z; // best: no verse is broken
   for(let z=BIG;z>=MIN;z-=2)if(put(all.slice(0,n),z))return z};
  const tries=[[all.length],by(n=>!all[n].trim()),by(n=>/[.;…!»]$/.test(all[n-1].trim())),by(()=>1)];
  let n=0;for(const g of tries){n=g.find(k=>fit(k))||0;if(n&&(n===all.length||n>=2))break}
  console.log('CARD',p.slug,n+'/'+all.length,fit(n));
 }});
</script>'''

def render(name):
    w, h, top, bottom, side, big, small = SIZES[name]
    page = CARD % dict(w=w, h=h, t=top, box=h-top-bottom, m=side, big=big, small=small, f=bottom-(150 if name == 'story' else 130 if name == 'post' else 78),
                       s=24 if name == 'link' else 31, data=json.dumps(poems, ensure_ascii=False).replace('<', '\\u003c'), host=SITE.split('//')[1])
    with tempfile.TemporaryDirectory() as d:
        d = pathlib.Path(d); (d/'c.html').write_text(page)
        r = subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', f'--user-data-dir={d}/u', f'--window-size={w},{h*len(poems)}',
                            '--virtual-time-budget=6000', '--enable-logging=stderr', f'--screenshot={d}/c.png', f'file://{d}/c.html'], capture_output=True, text=True, timeout=150)
        im = Image.open(d/'c.png').convert('RGB')
        for i, p in enumerate(poems):
            (ROOT/p['slug']).mkdir(exist_ok=True)
            im.crop((0, i*h, w, (i+1)*h)).save(ROOT/p['slug']/f'{name}.jpg', quality=88, optimize=True)
    return [name+' '+l.split('CARD ')[1].split('"')[0] for l in r.stderr.splitlines() if 'CARD ' in l]

e = html.escape
for p in poems:
    url, lines = SITE+p['slug']+'/', [l for l in p['text'].split('\n') if l.strip()]
    (ROOT/p['slug']).mkdir(exist_ok=True)
    body = re.sub('_([^_]+)_', r'<em>\1</em>', e(p['text']))
    (ROOT/p['slug']/'index.html').write_text(f'''<!DOCTYPE html>
<html lang="el">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(p['title'])} | Γωνιά εαυτού</title>
<meta name="description" content="{e(' '.join(lines[:2]).replace('_', ''))}">
<meta property="og:type" content="article">
<meta property="og:locale" content="el_GR">
<meta property="og:site_name" content="Γωνιά εαυτού">
<meta property="og:title" content="{e(p['title'])}">
<meta property="og:description" content="Ποίημα του Α.Ι. Πασχαλίδη από τη συλλογή Γωνιά εαυτού.">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{url}link.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="{url}">
<link rel="icon" href="../favicon.svg" type="image/svg+xml">
<script>location.replace('../'+location.search+'#{p['slug']}')</script>
<style>body{{margin:12vh auto;max-width:34em;padding:0 20px;background:#e3dfd9;color:#141315;font:italic 20px/1.65 Georgia,serif}}p{{white-space:pre-line}}em{{font-style:normal}}a{{color:inherit}}</style>
</head>
<body>
<h1>{e(p['title'])}</h1>
<p>{body}</p>
<a href="../">Α.Ι. Πασχαλίδης, Γωνιά εαυτού</a>
</body>
</html>
''')
with ThreadPoolExecutor(3) as x:
    for out in x.map(render, SIZES): print('\n'.join(out))
