#!/usr/bin/env python3
"""Make each poem's own page and the preview image of its link. Run again after changing poems.js:  python3 tools/make_share.py
Only some poems:  python3 tools/make_share.py porta ptsd
Needs Google Chrome and node."""
import base64, html, json, pathlib, re, subprocess, sys, tempfile
ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = 'https://gonia.aipaschalidis.com/'
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
poems = json.loads(subprocess.check_output(['node', '-e', 'global.window={};require("./poems.js");console.log(JSON.stringify(window.POEMS))'], cwd=ROOT))
if sys.argv[1:]: poems = [p for p in poems if p['slug'] in sys.argv[1:]]

PAGE = """<!DOCTYPE html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;1,400;1,500&family=GFS+Didot&display=block">
<script src="%s"></script><body><script>(async()=>{for(const p of %s){await CARDS.ready(p);const c=document.createElement('canvas');
CARDS.paint(c,p,CARDS.slides(p,'link','lamp')[0],'link','lamp');const i=document.createElement('i');i.id=p.slug;i.textContent=c.toDataURL('image/jpeg',.9);document.body.append(i)}})()</script>"""

def previews():
    """link.jpg: what appears when a poem's link is posted. Drawn by cards.js, like the images in the share window."""
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
        page = pathlib.Path(d)/'c.html'
        page.write_text(PAGE % ((ROOT/'cards.js').as_uri(), json.dumps(poems, ensure_ascii=False).replace('<', '\\u003c')))
        dom = subprocess.run([CHROME, '--headless=new', '--disable-gpu', f'--user-data-dir={d}/u', '--virtual-time-budget=8000', '--dump-dom', page.as_uri()], capture_output=True, text=True, timeout=90).stdout
    for p in poems:
        data = re.search(f'<i id="{p["slug"]}">data:image/jpeg;base64,([^<]+)<', dom)[1]
        (ROOT/p['slug']/'link.jpg').write_bytes(base64.b64decode(data))
        print(p['slug'], 'link.jpg')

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
previews()
