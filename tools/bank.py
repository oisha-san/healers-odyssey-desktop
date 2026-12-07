"""Question bank loader: web/questions/*.json (+ web/topics.json) -> JS text injected at /*__QUESTION_BANK__*/ ."""
import glob, json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MARK = '/*__QUESTION_BANK__*/'

def load(root=ROOT):
    topics = json.load(open(os.path.join(root, 'web', 'topics.json'), encoding='utf-8'))
    bank, ids, errors = {}, set(), []
    for f in sorted(glob.glob(os.path.join(root, 'web', 'questions', '*.json'))):
        d = json.load(open(f, encoding='utf-8'))
        spec = d['specialty']
        if spec not in topics: errors.append(f'{os.path.basename(f)}: unknown specialty "{spec}"')
        for q in d['questions']:
            where = f'{os.path.basename(f)}:{q.get("id")}'
            if not q.get('id') or q['id'] in ids: errors.append(f'{where}: missing/duplicate id')
            ids.add(q.get('id'))
            o = q.get('options', {})
            if sorted(o) != ['A', 'B', 'C', 'D'] or q.get('correct') not in o: errors.append(f'{where}: bad options/correct')
            if not q.get('q') or not q.get('explanation'): errors.append(f'{where}: missing text/explanation')
            for t in q.get('topics', []):
                if t not in topics.get(spec, []): errors.append(f'{where}: topic not in specialty: {t}')
        bank[spec] = d['questions']
    return bank, topics, errors

def js(root=ROOT):
    bank, topics, errors = load(root)
    if errors: raise SystemExit('Question bank errors:\n  ' + '\n  '.join(errors[:30]))
    slim = {s: [{k: v for k, v in q.items() if k != 'autoTagged'} for q in qs] for s, qs in bank.items()}
    return 'const QUIZ_BANK = ' + json.dumps(slim, ensure_ascii=False, separators=(',', ':')) + ';'

def inject(script_text, root=ROOT):
    assert MARK in script_text, 'question-bank marker missing from script.js'
    return script_text.replace(MARK, js(root), 1)

if __name__ == '__main__':
    b, t, e = load()
    print(sum(len(v) for v in b.values()), 'questions,', len(b), 'specialties,', len(e), 'errors')
    for x in e[:20]: print(' ', x)
