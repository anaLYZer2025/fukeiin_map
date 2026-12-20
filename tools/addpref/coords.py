# 座標：日本郵便の局所検索 map.japanpost.jp（かなグループ・市区町村一覧の「次へ」ページもすべてたどる）。無ければ国土地理院。
#   python3 coords.py <県コード>   raw.json + abolished.json → pref.json（la/lo/src 付き）と abolished.json に座標
# map.japanpost.jp と msearch.gsi.go.jp はコンテナから届かない → actions.yml（GitHub Actions）で実行する。
# src: jp = 局名＋郵便番号一致 / jp? = 局名のみ一致 / gsi = 住所から（要確認：check_coords.py）
import json, re, time, html, urllib.request, urllib.parse
from fk import *
P = pref(); P2 = P.p2
UA = {'User-Agent': 'Mozilla/5.0 (fukeiin-map data)'}
def get(u, enc='euc-jp'):
    for t in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40).read().decode(enc, 'replace')
        except Exception as e: print('retry', u, e); time.sleep(3 + t * 3)
    return ''
offs = P.load('raw.json'); abo = P.load('abolished.json', [])
MAP = 'https://map.japanpost.jp/p/search/'
seen = set(); queue = [f'{MAP}search.htm?type=ShopA&area1={P2}']; shops = {}; npages = 0
def canon(u):
    p = urllib.parse.urlsplit(u); return p.path + '?' + urllib.parse.urlencode(sorted(urllib.parse.parse_qsl(p.query)))
while queue and npages < 6000:
    u = queue.pop(0); c = canon(u)
    if c in seen: continue
    seen.add(c); h = get(u); npages += 1; time.sleep(.2)
    for href, txt in re.findall(r'href="([^"]*dtl/[^"]*)"[^>]*>(.*?)</a>', h, re.S):
        t = html.unescape(re.sub(r'<[^>]+>', '', txt)).replace('\xa0', '').strip().split('\n')[0].strip()
        if t: shops.setdefault(t, set()).add(urllib.parse.urljoin(u, html.unescape(href)))
    for href in re.findall(r'href="([^"]*search\.htm\?[^"]*)"', h):
        nu = urllib.parse.urljoin(u, html.unescape(href)); q = dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(nu).query))
        if q.get('area1') == P2 and q.get('type', 'ShopA') == 'ShopA' and canon(nu) not in seen: queue.append(nu)
print('pages', npages, 'shops', len(shops))
def norm(s): return re.sub(r'[（(].*?[)）]', '', s).replace('郵便局', '').replace(' ', '').replace('　', '').replace('ヶ', 'ケ').strip()
byname = {}
for t, us in shops.items():
    for u in us: byname.setdefault(norm(t), []).append(u)
def gsi(o):
    a = P.strip_pref(o['a'])
    try:
        r = json.loads(get('https://msearch.gsi.go.jp/address-search/AddressSearch?q=' + urllib.parse.quote(a), 'utf-8'))
        if r:
            lo, la = r[0]['geometry']['coordinates']; o['la'], o['lo'], o['src'] = round(la, 5), round(lo, 5), 'gsi'
    except Exception as e: print('gsi', o['n'], e)
    time.sleep(.4)
miss = []
for o in offs:
    best = None
    for u in byname.get(norm(re.sub(r'（旧[^）]*）', '', o['n'])), [])[:4]:
        h = get(u); time.sleep(.25)
        m = re.search(r'ZdcEmapInit\(\s*["\']?([\d.]+)["\']?\s*,\s*["\']?([\d.]+)', h)
        if not m: continue
        a, b = float(m.group(1)), float(m.group(2)); la, lo = (a, b) if a < b else (b, a)
        if la > 1000: la, lo = la / 3600000, lo / 3600000
        zipok = bool(o.get('zip')) and o['zip'].replace('-', '') in h.replace('-', '')
        ym = re.search(r'\(\s*([ぁ-んー・]+?)ゆうびんきょく\s*\)', re.sub(r'<[^>]+>|&nbsp;', ' ', h))   # 公式の局名読み（いわみいわいゆうびんきょく）
        if best is None or zipok: best = (la, lo, zipok, ym.group(1) if ym else '')
        if zipok: break
    if best:
        o['la'], o['lo'], o['src'] = round(best[0], 5), round(best[1], 5), 'jp' if best[2] else 'jp?'
        if best[3]: o['yomi'] = best[3]
    else: miss.append(o); gsi(o)
for o in abo: gsi(o)          # 廃止局は局所検索に無いので住所から
print('jp', len(offs) - len(miss), 'of', len(offs), 'gsi', [o['n'] for o in miss])
P.save('pref.json', offs); P.save('abolished.json', abo); P.save('shops.json', sorted(shops))
