# 住所の読み（県|市町村|町名）と行政区画名の読み → adr.json {address:{id:よみ}, admin:{名:よみ}}
#   python3 adr.py <県コード>   読みが無い町村は extra.json の extra_mun {"球磨郡湯前町":"くまぐんゆのまえまち"}
# 落とし穴：「郡」は町/村が続くときだけ（小郡市・蒲郡市・郡山市は郡ではない）。政令市は区まで分ける（静岡県は2市）。
import csv, re
from fk import *
P = pref(); S = SHARED + '/'
mun = {}; towns = {}
for r in csv.reader(open(S + 'latest.csv', encoding='utf-8')):
    if r[0] != P.p2: continue
    m = r[5]; mun[m] = hira(r[6]); k = r[9].split(' ')[0]
    base = re.sub(r'[一二三四五六七八九十]+丁目$', '', r[8])
    if base and k: towns.setdefault(m, {})[base] = hira(k)
mun.update(P.extra.get('extra_mun', {}))
def split_mun(m, rd):
    g = gun_split(m)
    if g:
        i = rd.find('ぐん'); return [(g[0], rd[:i + 2]), (g[1], rd[i + 2:])]
    for wn, wr in P.wards:
        if m.startswith(wn) and m.endswith('区') and m != wn:
            assert rd.startswith(wr), (m, rd); return [(wn, wr), (m[len(wn):], rd[len(wr):])]
    return [(m, rd)]
def norm(a): return re.sub('^(' + P.name + ')+', '', a).replace('ケ', 'ヶ')
def adr(a):
    a = norm(a)
    ms = sorted([m for m in mun if a.startswith(m.replace('ケ', 'ヶ'))], key=len, reverse=True)
    if not ms:   # 郡を省いた住所（沖縄県南風原町…）
        ms = sorted([m for m in mun if gun_split(m) and a.startswith(strip_gun(m).replace('ケ', 'ヶ'))], key=len, reverse=True)
        if not ms: return None, []
        a = gun_split(ms[0])[0] + a
    m = ms[0]; rest = a[len(m):]
    parts = [P.kana] + [x[1] for x in split_mun(m, mun[m])]
    ts = sorted([t for t in towns.get(m, {}) if rest.startswith(t)], key=len, reverse=True)
    if ts: parts.append(towns[m][ts[0]])
    return '|'.join(parts), split_mun(m, mun[m])
out = {}; adm = {P.name: P.kana}; miss = []
for o in P.load('pref.json') + P.load('abolished.json', []):
    r, ms = adr(P.addr(o))
    if not r: miss.append((o['id'], o['a'])); continue
    out[str(o['id'])] = r
    for k, v in ms: adm[k] = v
P.save('adr.json', {'address': out, 'admin': adm})
print(len(out), 'admin', len(adm), 'MISS（extra_mun か住所を直す）:', miss)
