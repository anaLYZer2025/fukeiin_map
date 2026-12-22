#!/usr/bin/env python3
"""famous.tsv の名所を data/places.json に足す（何度実行しても同じ結果）。
   人気は閲覧数がないので一律 80（表示はしない。同名の小社・店より上に出すための値）。
   同じ名前が 6km 以内にすでにあれば足さず、人気だけ 80 以上にそろえる。
   使い方：python3 tools/places/add_famous.py [places.json]   ← mkplaces.py のあとに実行"""
import json, math, os, sys
H = os.path.dirname(os.path.abspath(__file__))
F = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, '../../data/places.json')
P = 80
d = json.load(open(F)); L = d['l']; by = {}
for x in L: by.setdefault(x[0], []).append(x)
add = up = 0
for line in open(os.path.join(H, 'famous.tsv')):
    line = line.rstrip('\n')
    if not line or line[0] == '#': continue
    n, ct, la, lo, *al = line.split('\t'); la = float(la); lo = float(lo)
    for m in [n] + (al[0].split(',') if al and al[0] else []):
        near = [x for x in by.get(m, []) if math.hypot((x[2]-la)*111, (x[3]-lo)*91) < 6]
        if near:
            b = max(near, key=lambda x: x[4])
            if b[4] < P: b[4] = P; up += 1
            continue
        x = [m, ct, round(la, 4), round(lo, 4), P, 1]; L.append(x); by.setdefault(m, []).append(x); add += 1
json.dump(d, open(F, 'w'), ensure_ascii=False, separators=(',', ':'))
print('added', add, 'raised', up, 'total', len(L))
