#!/usr/bin/env python3
"""Copy the web sources into app/, swapping CDN dependencies for local files.
Usage: python3 tools/build_app.py [source_dir]   (default: ./web)"""
import os, re, sys, json, shutil
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, 'web')
app = os.path.join(root, 'app')
os.makedirs(os.path.join(app, 'fonts'), exist_ok=True)
os.makedirs(os.path.join(app, 'vendor'), exist_ok=True)

html = open(os.path.join(src, 'index.html'), encoding='utf-8').read()
css = open(os.path.join(src, 'styles.css'), encoding='utf-8').read()
js = open(os.path.join(src, 'script.js'), encoding='utf-8').read()
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bank
js = bank.inject(js, root)   # questions live in web/questions/*.json

# 1) fonts: Google Fonts @import -> local @font-face
fonts = []
for fam, folder, weights in (('Cinzel', 'cinzel', (400, 600, 700)), ('Inter', 'inter', (400, 500, 600, 700))):
    for w in weights:
        name = f'{folder}-latin-{w}-normal.woff2'
        shutil.copy(os.path.join(root, 'node_modules', '@fontsource', folder, 'files', name), os.path.join(app, 'fonts', name))
        fonts.append(f"@font-face{{font-family:'{fam}';font-style:normal;font-weight:{w};font-display:swap;src:url('fonts/{name}') format('woff2');}}")
css, n = re.subn(r"@import url\('https://fonts\.googleapis\.com[^']*'\);", '/* fonts are bundled locally */\n' + '\n'.join(fonts), css)
assert n == 1, 'font @import not found'

# 2) Tone.js CDN -> local
shutil.copy(os.path.join(root, 'node_modules', 'tone', 'build', 'Tone.js'), os.path.join(app, 'vendor', 'Tone.js'))
html, n = re.subn(r'<script src="https://cdnjs\.cloudflare\.com/ajax/libs/tone/[^"]*"></script>', '<script src="vendor/Tone.js"></script>', html)
assert n == 1, 'Tone script tag not found'

# 2b) offline avatar fallback instead of placehold.co
js = js.replace("https://placehold.co/110x110/2a2a2a/f4c430?text=Healer", "assets/avatar-fallback.png")
html = re.sub(r"this\.src='https://placehold\.co/[^']*'", "this.src='assets/avatar-fallback.png'", html)

# 3) Content-Security-Policy: local code only; remote images/audio/APIs allowed (cached by the main process)
csp = ("default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; "
       "img-src 'self' data: blob: https:; media-src 'self' blob: https:; font-src 'self' data:; worker-src 'self' blob:; "
       "connect-src 'self' https://api.jsonbin.io http://127.0.0.1:8765 http://localhost:8765")
html = html.replace('<meta charset="UTF-8">', '<meta charset="UTF-8">\n    <meta http-equiv="Content-Security-Policy" content="' + csp + '">', 1)

# 3b) desktop-only UI (backup card)
shutil.copy(os.path.join(root, 'desktop-ui.js'), os.path.join(app, 'desktop-ui.js'))
html = html.replace('<script src="script.js"></script>', '<script src="script.js"></script>\n    <script src="desktop-ui.js"></script>', 1)
assert 'desktop-ui.js' in html, 'script tag for script.js not found'

open(os.path.join(app, 'index.html'), 'w', encoding='utf-8').write(html)
open(os.path.join(app, 'styles.css'), 'w', encoding='utf-8').write(css)
open(os.path.join(app, 'script.js'), 'w', encoding='utf-8').write(js)

# 4) offline asset manifest (avatars + music) for the main-process cache
urls = sorted(set(re.findall(r"https://(?:i\.imgur\.com|incompetech\.com|www\.scottbuckley\.com\.au)/[^\s'\"`)<>]+", js)))
music = [u for u in urls if 'imgur' not in u]
images = [u for u in urls if 'imgur' in u]
json.dump({'images': images, 'music': music}, open(os.path.join(root, 'assets-manifest.json'), 'w'), indent=1)
print(f'app/ built: {len(images)} images, {len(music)} music urls, css {len(css)//1024}KB, js {len(js)//1024}KB')
