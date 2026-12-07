#!/usr/bin/env python3
"""Per-topic question coverage. Usage: coverage.py [--spec NAME] [--missing] [--csv out.csv]  (goal: every topic >= 1; stretch 2+)"""
import argparse, collections, csv, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bank
ap = argparse.ArgumentParser(); ap.add_argument('--spec'); ap.add_argument('--missing', action='store_true'); ap.add_argument('--csv')
a = ap.parse_args()
b, topics, errs = bank.load()
cnt = collections.Counter((s, t) for s, qs in b.items() for q in qs for t in q.get('topics', []))
rows = []; tot = ok = 0
print(f"{'specialty':38} {'topics':>6} {'3+':>5} {'1-2':>5} {'0':>5}  {'untagged Qs':>11}")
for s, ts in topics.items():
    if a.spec and s.lower() != a.spec.lower(): continue
    c3 = sum(1 for t in ts if cnt[(s, t)] >= 1); c12 = sum(1 for t in ts if 0 < cnt[(s, t)] < 2); c0 = len(ts) - c3 - c12
    un = sum(1 for q in b.get(s, []) if not q.get('topics'))
    tot += len(ts); ok += c3
    print(f'{s:38} {len(ts):6} {c3:5} {c12:5} {c0:5}  {un:11}')
    for t in ts:
        rows.append((s, t, cnt[(s, t)]))
        if a.missing and cnt[(s, t)] < 3: print(f'    [{cnt[(s, t)]}] {t}')
print(f'\nTOTAL: {ok}/{tot} topics have 1+ questions ({100*ok//max(tot,1)}%); {sum(len(v) for v in b.values())} questions; need ~{3*tot-sum(min(3,c) for _,_,c in rows)} more tagged questions')
if a.csv:
    csv.writer(open(a.csv, 'w', newline='', encoding='utf-8')).writerows([('specialty', 'topic', 'questions')] + rows)
