#!/usr/bin/env python3
"""stations_add.tsv の駅を data/places.json に足す（何度実行しても同じ結果）。
   元の一覧（places_base.json）は乗換駅のグループの代表名だけを使っていたので、大阪・三ノ宮・原宿・赤坂見附などが抜けていた（ZZ241）。
   元データ：piuccio/open-data-jp-railway-stations の各駅名。今は使われていない名前は今の名前に直した。別の駅は1つにまとめない（三ノ宮・三宮・神戸三宮）。
   使い方：python3 tools/places/add_stations.py [places.json]   ← fix_pop.py のあとに実行"""
import json, math, os, sys
H = os.path.dirname(os.path.abspath(__file__))
F = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, '../../data/places.json')
d = json.load(open(F)); by = {}; add = 0
for x in d['s']: by.setdefault(x[0], []).append(x)
for line in open(os.path.join(H, 'stations_add.tsv')):
    if line[0] == '#' or not line.strip(): continue
    n, k, la, lo, p = line.rstrip('\n').split('\t'); la = float(la); lo = float(lo)
    if any(math.hypot((x[2]-la)*111, (x[3]-lo)*91) < 2 for x in by.get(n, [])): continue
    x = [n, int(k), la, lo, int(p)]; d['s'].append(x); by.setdefault(n, []).append(x); add += 1
json.dump(d, open(F, 'w'), ensure_ascii=False, separators=(',', ':'))
print('駅を追加', add, '合計', len(d['s']))
