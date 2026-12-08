#!/usr/bin/env python3
"""Merge an authored batch into web/questions/. Batch = JSON list of
{"specialty","topic","q","options":{"A","B","C","D"},"correct","explanation"}  (topic must match a name in web/topics.json).
Correct letters are randomised on import so the bank has no positional bias. Duplicates (same stem) are skipped.
Usage: add_questions.py content/batch-01.json [--dry]"""
import hashlib, json, os, random, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bank
root = bank.ROOT
norm = lambda t: re.sub(r'[^a-z0-9 ]+', ' ', t.lower()).strip()
src = sys.argv[1]; dry = '--dry' in sys.argv
batch = json.load(open(src, encoding='utf-8'))
topics = json.load(open(os.path.join(root, 'web', 'topics.json'), encoding='utf-8'))
files = {}; added = skipped = 0; bad = []
random.seed(hash(src) & 0xffff)
for it in batch:
    spec, topic = it['specialty'], it['topic']
    if spec not in topics or topic not in topics[spec]: bad.append(f'unknown specialty/topic: {spec} / {topic}'); continue
    slug = re.sub(r'[^a-z0-9]+', '-', spec.lower()).strip('-'); path = os.path.join(root, 'web', 'questions', slug + '.json')
    d = files.setdefault(path, json.load(open(path, encoding='utf-8')) if os.path.exists(path) else {'specialty': spec, 'questions': []})
    opts = [it['options'][k] for k in 'ABCD']; right = it['options'][it['correct']]
    if len(set(opts)) != 4: bad.append('duplicate options: ' + it['q'][:60]); continue
    random.shuffle(opts)
    h = hashlib.sha1(norm(it['q']).encode()).hexdigest()[:8]
    if any(q['id'] == 'q_' + h for f in files.values() for q in f['questions']): skipped += 1; continue
    d['questions'].append({'id': 'q_' + h, 'topics': [topic], 'q': it['q'], 'options': dict(zip('ABCD', opts)), 'correct': 'ABCD'[opts.index(right)], 'explanation': it['explanation']}); added += 1
if bad: print('\n'.join(bad)); sys.exit(1)
if not dry:
    for path, d in files.items(): json.dump(d, open(path, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print(f'added {added}, skipped {skipped} duplicates' + (' (dry run)' if dry else ''))
