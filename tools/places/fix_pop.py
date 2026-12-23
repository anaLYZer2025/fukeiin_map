#!/usr/bin/env python3
"""fix_pop.tsv に従って data/places.json の人気と名前を直す（何度実行しても同じ結果）。
   人気は「その場所の記事」の閲覧数だけを持つ。人物・事故・会社・車両・動物などの記事につながっていた地点は 0 にする（地点は消さない）。
   名前は、英字が落ちて欠けていたもの（NMB48劇場 →「48劇場」）を元に戻す。
   使い方：python3 tools/places/fix_pop.py [places.json]   ← add_famous.py のあとに実行"""
import json, math, os, sys
H = os.path.dirname(os.path.abspath(__file__))
F = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, '../../data/places.json')
d = json.load(open(F)); by = {}
for x in d['l']: by.setdefault((x[2], x[3]), []).append(x)
pop = name = 0; miss = []
for line in open(os.path.join(H, 'fix_pop.tsv')):
    if line[0] == '#' or not line.strip(): continue
    n, ct, la, lo, p, nn, *_ = line.rstrip('\n').split('\t')
    hit = [x for x in by.get((float(la), float(lo)), []) if x[0] in (n, nn)]
    if not hit: miss.append(n); continue
    for x in hit:
        if x[4] != int(p): x[4] = int(p); pop += 1
        if nn and x[0] != nn: x[0] = nn; name += 1
# 名前を戻したら、すぐ近く（1km 以内）に同じ名前の点がもうあった時は1つにまとめる（札幌の JRタワー）
fixed = {l.split('\t')[5] for l in open(os.path.join(H, 'fix_pop.tsv')) if l[0] != '#' and l.count('\t') > 5} - {''}
seen = {}; keep = []
for x in sorted(d['l'], key=lambda x: -x[4]) if fixed else []:
    if x[0] not in fixed: continue
    if any(math.hypot((x[2]-y[2])*111, (x[3]-y[3])*91) < 1 for y in seen.get(x[0], [])): keep.append(id(x))
    seen.setdefault(x[0], []).append(x)
d['l'] = [x for x in d['l'] if id(x) not in keep]
json.dump(d, open(F, 'w'), ensure_ascii=False, separators=(',', ':'))
print('重複', len(keep), '人気', pop, '名前', name, '見つからない', len(miss), miss[:10])
