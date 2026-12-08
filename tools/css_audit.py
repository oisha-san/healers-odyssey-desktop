#!/usr/bin/env python3
"""Find CSS rules whose class/id selectors appear nowhere in index.html or script.js.
   python3 tools/css_audit.py            -> report
   python3 tools/css_audit.py --strip    -> rewrite web/styles.css without the unused rules
Conservative: a class counts as used if its full name appears in html/js, or if js builds names from its hyphen-prefix (e.g. `tier-${x}`)."""
import re, sys, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
css = open(f'{root}/web/styles.css', encoding='utf-8').read()
src = open(f'{root}/web/index.html', encoding='utf-8').read() + '\n' + open(f'{root}/web/script.js', encoding='utf-8').read() + '\n' + open(f'{root}/desktop-ui.js', encoding='utf-8').read()

def used_name(name):
    if name in src: return True
    parts = name.split('-')
    for i in range(1, len(parts)):
        pre = re.escape('-'.join(parts[:i]))
        if re.search(pre + r"-(\$\{|['\"`]\s*\+)", src) or re.search(pre + r"-['\"`]", src) and False: return True
    return False

def split_rules(text):
    """top-level split into (prelude, body, start, end) respecting nesting and comments"""
    out = []; i = 0; n = len(text)
    while i < n:
        m = re.compile(r'\s*').match(text, i); i = m.end()
        if i >= n: break
        if text.startswith('/*', i):
            j = text.index('*/', i) + 2; out.append(('comment', text[i:j], i, j)); i = j; continue
        j = i
        while j < n and text[j] not in '{;': j += 1
        if j >= n: break
        if text[j] == ';': out.append(('stmt', text[i:j + 1], i, j + 1)); i = j + 1; continue
        depth = 1; k = j + 1
        while k < n and depth:
            if text.startswith('/*', k): k = text.index('*/', k) + 2; continue
            if text[k] == '{': depth += 1
            elif text[k] == '}': depth -= 1
            k += 1
        out.append((text[i:j].strip(), text[j + 1:k - 1], i, k)); i = k
    return out

removed = []; kept_dynamic = []
def audit(text, depth=0):
    res = []
    for pre, body, s, e in split_rules(text):
        if pre in ('comment', 'stmt'): res.append(text[s:e]); continue
        if pre.startswith('@media') or pre.startswith('@supports'):
            inner = audit(body, depth + 1)
            if inner.strip(): res.append(f'{pre} {{\n{inner}\n}}')
            else: removed.append(f'(empty {pre})')
            continue
        if pre.startswith('@'): res.append(text[s:e]); continue      # keyframes, font-face, etc.: keep
        sels = [x.strip() for x in re.split(r',(?![^(]*\))', pre) if x.strip()]
        keep = []
        for sel in sels:
            names = re.findall(r'(?<![\w-])[.#]([A-Za-z_][\w-]*)', re.sub(r'\[[^\]]*\]', '', sel))
            if all(used_name(nm) for nm in names): keep.append(sel)
            else: removed.append(sel)
        if keep: res.append(f"{', '.join(keep)} {{{body}}}")
    return '\n'.join(res)

new = audit(css)
print(f'selectors removed: {len(removed)}   css {len(css)//1024}KB -> {len(new)//1024}KB')
for r in removed[:400]: print('  -', r[:110])
if '--strip' in sys.argv:
    open(f'{root}/web/styles.css', 'w', encoding='utf-8').write(new); print('web/styles.css rewritten')
