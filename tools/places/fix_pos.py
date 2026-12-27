#!/usr/bin/env python3
"""fix_pos.tsv に従って data/places.json の位置を直す（何度実行しても同じ結果）。
   大きな公園・湖は、面の真ん中（湖の中・山の中）ではなく、訪れる人が集まる場所に置く。
   直した地点は「正確」の印（6番目の値 1）を付け、押した時に地図検索の位置で上書きしない。
   新しい位置が空の行は、同じ場所の重複（位置が粗い方）なので消す。
   使い方：python3 tools/places/fix_pos.py [places.json]   ← fix_pop.py のあとに実行"""
import json, os, sys
H = os.path.dirname(os.path.abspath(__file__))
F = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, '../../data/places.json')
d = json.load(open(F)); n = gone = 0; miss = []
for line in open(os.path.join(H, 'fix_pos.tsv')):
    if line[0] == '#' or not line.strip(): continue
    name, ct, la, lo, la2, lo2, ct2, at, *_ = line.rstrip('\n').split('\t')
    old = [x for x in d['l'] if x[0] == name and x[1] == ct and (x[2], x[3]) == (float(la), float(lo))]
    if not la2:
        d['l'] = [x for x in d['l'] if not any(x is y for y in old)]; gone += len(old); continue
    new = [float(la2), float(lo2)]
    old = old or [x for x in d['l'] if x[0] == name and x[1] == (ct2 or ct) and x[2:4] == new]
    if not old:
        if not any(x[0] == name and x[1] == (ct2 or ct) and x[2:4] == new for x in d['l']): miss.append(name)
        continue
    for x in old:
        if x[2:4] != new or x[5:] != [1, at]: x[2:4] = new; x[5:] = [1, at]; x[1] = ct2 or ct; n += 1
json.dump(d, open(F, 'w'), ensure_ascii=False, separators=(',', ':'))
print('位置', n, '重複', gone, '見つからない', len(miss), miss)
