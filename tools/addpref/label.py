# 市町村名ラベルの位置 = OSM の place ノード（同名の city/town/village/suburb/quarter、その市町村の中を優先）→ label.json
#   python3 label.py <県コード>   無い市町村は index 側で重心を使う。政令市の区は区名で探す。
# ラベルは点を隠さないよう index 側で動かす（label_check.js で必ず確認）。
import json, re
from shapely.geometry import shape, Point
from fk import *
P = pref(); S = SHARED + '/'
m = P.load('muni_min.json'); osm = json.load(open(S + f'osm_places_{P.p2}.json', encoding='utf-8'))['elements']
KINDS = ['city', 'town', 'village', 'suburb', 'quarter']
out = {}; miss = []
for f in m['features']:
    n = f['properties']['name']; base = strip_gun(n)
    for wn, _ in P.wards:
        if n.startswith(wn) and n != wn: base = n[len(wn):]
    g = shape(f['geometry'])
    c = [e for e in osm if e.get('tags', {}).get('name') == base and e['tags'].get('place') in KINDS]
    c = sorted(c, key=lambda e: (not g.buffer(0.01).contains(Point(e['lon'], e['lat'])), KINDS.index(e['tags']['place'])))
    if c: out[n] = [round(c[0]['lat'], 5), round(c[0]['lon'], 5)]
    else: miss.append(n)
P.save('label.json', out)
print(len(out), 'miss', miss)
