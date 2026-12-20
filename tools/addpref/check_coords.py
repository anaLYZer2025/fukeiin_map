# 座標チェック：住所の市町村の中にあるか（OUTSIDE）／町丁目の代表点から 1.5km 以上離れていないか（FAR）／局所検索以外の座標（SRC）
#   python3 check_coords.py <県コード>   pref.json を読む。出たものは extra.json の coord で直す
# 既知の落とし穴：公式住所が「埼玉県埼玉県…」と県名を重ねる → GSI が行田市埼玉に置いた（strip_pref で直す）
import csv, json, re, math
from shapely.geometry import shape, Point
from fk import *
P = pref(); S = SHARED + '/'
d = json.load(open(S + f'N03_{P.p2}.json', encoding='utf-8')); Pm = {}
for f in d['features']:
    p = f['properties']; n = (p['N03_003'] or '') + p['N03_004']; g = shape(f['geometry'])
    Pm[n] = Pm[n].union(g) if n in Pm else g
towns = {}
for r in csv.reader(open(S + 'latest.csv', encoding='utf-8')):
    if r[0] != P.p2 or not r[12]: continue
    towns.setdefault(r[5], {}).setdefault(re.sub(r'[一二三四五六七八九十]+丁目$', '', r[8]), []).append((float(r[12]), float(r[13])))
def norm(s): return re.sub('^(' + P.name + ')+', '', s).replace('ヶ', 'ケ')
def dk(a, b, c, e): return 6371 * math.hypot(math.radians(c - a), math.radians(e - b) * math.cos(math.radians(a)))
fix = P.extra.get('coord', {})
n_bad = 0
for o in P.load('pref.json'):
    if str(o['id']) in fix: o['la'], o['lo'], o['src'] = *fix[str(o['id'])], 'fix'
    if 'la' not in o: print('NOCOORD', o['id'], o['n'], o['a']); n_bad += 1; continue
    a = norm(P.addr(o))
    ms = sorted([m for m in Pm if a.startswith(norm(m)) or a.startswith(norm(strip_gun(m)))], key=len, reverse=True)
    if not ms: print('NOMUN', o['id'], o['n'], o['a']); continue
    pt = Point(o['lo'], o['la'])
    if not Pm[ms[0]].contains(pt): print('OUTSIDE', round(Pm[ms[0]].distance(pt) * 100, 2), 'km', o['id'], o['n'], o['a'], o['la'], o['lo'], o.get('src')); n_bad += 1
    tm = [m for m in towns if a.startswith(norm(m)) or a.startswith(norm(strip_gun(m)))]
    if tm:
        m = max(tm, key=len); rest = a[len(norm(m)):] if a.startswith(norm(m)) else a[len(norm(strip_gun(m))):]
        ts = sorted([t for t in towns[m] if t and rest.startswith(t)], key=len, reverse=True)
        if ts:
            best = min(dk(o['la'], o['lo'], p[0], p[1]) for p in towns[m][ts[0]])
            if best > 1.5: print('FAR', round(best, 1), 'km', o['id'], o['n'], o['a'], o.get('src'))
    if o.get('src') not in ('jp', 'fix'): print('SRC', o.get('src'), o['id'], o['n'], o['a'])
print('OUTSIDE/NOCOORD', n_bad)
