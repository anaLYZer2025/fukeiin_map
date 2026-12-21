import json,re
from shapely.geometry import shape,Point
from shapely.strtree import STRtree
mf=json.load(open('jt/data/municipality/geojson/s0010/N03-21_210101.json'))['features']
geoms=[];props=[]
for f in mf:
    try:g=shape(f['geometry']).buffer(0)
    except Exception:continue
    geoms.append(g);props.append(f['properties'])
tree=STRtree(geoms)
def where(la,lo):
    p=Point(lo,la);idx=tree.query(p)
    best=None
    for i in idx:
        if geoms[i].contains(p):best=i;break
    if best is None:
        idx=tree.query(p.buffer(0.03))
        if len(idx):best=min(idx,key=lambda i:geoms[i].distance(p))
    if best is None:return None
    q=props[best];city=(q.get('N03_003') or '')
    if city.endswith('郡'):city=''  # 郡 → 町村名だけ
    return q['N03_001'],city+(q.get('N03_004') or '')
SKIP_A={'school','kindergarten','police','post_office','bank','fire_station','driving_school','prison','clinic','dentist','pharmacy','doctors','childcare','social_facility','fuel','parking','toilets','car_rental','bus_station','taxi','marketplace','townhall','courthouse','community_centre','nursing_home','studio','research_institute','college'}
SKIP_B={'apartments','office','house','residential','school','hospital','industrial','warehouse','construction'}
d=json.load(open('osm_raw.json'))['elements']
seen={};out=[]
# 同じ記事を指す要素が複数あるとき（ZZ102 gg2, Alice OK 2026-12-21）
#  - 削除しない：実在の地点は自分の名前で残す。人気（記事の閲覧数）は、記事と確実に結びつく1点だけが持つ。ほかは人気 0（z=1）。
#  - 記事名と名前の一致：表記ゆれ（空白・全半角・旧字体）をそろえて 完全一致 > 名前が記事名を含む > 不一致。括号の消歧義（清水寺 (京都市)）は所在地で確かめ、合わなければ人気なし。
#  - 同じ実体（1km 以内）で同じ名前の点と面 → 1つにまとめる（面を優先）。名前が違えば別の地点（稲荷山 と 伏見稲荷大社）。
#  - 3か所以上・5km 以上に散らばる記事（チェーン・団体・街道・川）→ 復核リスト。店舗（shop・飲食・brand）は落とす。記事名と完全一致が1点だけならそれが人気を持つ。
import math, unicodedata
OLD = str.maketrans('嶋澤濱廣櫻龍瀧國澁邊邉齋齊髙﨑寳榮實舊鐵驛會壽壹勝穗淺藏峯冨眞靜縣與學', '島沢浜広桜竜滝国渋辺辺斎斉高崎宝栄実旧鉄駅会寿壱勝穂浅蔵峰富真静県与学')
def norm(s):
    s = unicodedata.normalize('NFKC', s or '').translate(OLD)
    return re.sub(r'[\s・･]', '', s)
def base(t): return re.sub(r'\s*\(.*?\)$', '', t)
from difflib import SequenceMatcher
def tier(n, t):   # 0 完全一致 / 1 片方がもう片方を含む・共通部分が4字以上（日光二荒山神社↔二荒山神社, 大山阿夫利神社↔阿夫利神社本社）/ 2 不一致
    a, b = norm(n), norm(base(t))
    if a == b: return 0
    if b and (b in a or (len(a) >= 3 and a in b)): return 1
    m = SequenceMatcher(None, a, b).find_longest_match(0, len(a), 0, len(b))
    return 1 if m.size >= 4 else 2
BYNAME = {}
for g, q in zip(geoms, props):
    for k in ('N03_001', 'N03_003', 'N03_004'):
        if q.get(k): BYNAME.setdefault(q[k], []).append(g)
def disamb_ok(t, la, lo):
    m = re.search(r'\((.*?)\)$', t)
    if not m: return True
    ws = [w for w in re.split(r'[・、,\s]', m.group(1)) if w in BYNAME]
    if not ws: return True          # 括弧が地名でない（寺院・小説…）→ 判断しない
    p = Point(lo, la)               # 境界は簡略化版（s0010）なので 1.5km の余裕
    return any(g.distance(p) < (0.15 if w[-1] in '都道府県' else 0.015) for w in ws for g in BYNAME[w])   # 県名なら海の上（端島・橘湾）も可
COMM_A = {'cafe','restaurant','fast_food','bar','pub','bank','atm','vending_machine','car_wash','ice_cream','food_court'}
def commercial(t): return 'shop' in t or 'office' in t or t.get('amenity') in COMM_A or 'brand' in t or 'brand:wikidata' in t or t.get('man_made') == 'works' or t.get('landuse') == 'industrial'
# 人気を持たない点として残すのは「行く場所」だけ（寺社・名所・山・川・公園・博物館・図書館・史跡…）。店・ホテル・会社・放送所などは落とす
def placeish(t):
    if commercial(t) or t.get('tourism') in ('hotel', 'motel', 'hostel', 'guest_house', 'apartment'): return False
    return (t.get('amenity') in ('place_of_worship', 'library', 'university', 'theatre', 'arts_centre')
            or t.get('tourism') in ('attraction', 'museum', 'viewpoint', 'artwork', 'gallery', 'zoo', 'aquarium', 'theme_park', 'information') and t.get('information') in (None, 'board')
            or any(k in t for k in ('historic', 'natural', 'waterway', 'mountain_pass', 'heritage'))
            or t.get('leisure') in ('park', 'garden', 'nature_reserve') or t.get('man_made') in ('bridge', 'lighthouse', 'tower', 'dam')
            or t.get('bridge') or t.get('aeroway') == 'aerodrome' or t.get('leisure') in ('stadium', 'sports_centre') or t.get('place') in ('island', 'islet', 'locality'))
def km(a, b): return math.hypot((a['la']-b['la'])*111, (a['lo']-b['lo'])*91)

# 散在の判定は名前なし・除外対象も含めた全要素で（従来どおり）
locs = {}
for e in d:
    w = e['tags'].get('wikipedia', '')
    la = e.get('lat') or e.get('center', {}).get('lat'); lo = e.get('lon') or e.get('center', {}).get('lon')
    if w.startswith('ja:') and la is not None: locs.setdefault(w[3:].split('#')[0], []).append({'la': la, 'lo': lo})
MULTI = {k for k, l in locs.items() if len(l) >= 3 and max(km(a, b) for a in l for b in l) > 5}
groups = {}
for e in d:
    t=e['tags'];n=t.get('name');w=t.get('wikipedia','')
    if not n or not w.startswith('ja:'):continue
    if t.get('amenity') in SKIP_A or t.get('building') in SKIP_B and not any(k in t for k in ('tourism','historic','leisure','amenity')):continue
    if t.get('natural')=='coastline' or t.get('building')=='train_station' or t.get('railway'):continue
    if t.get('amenity')=='hospital':continue
    la=e.get('lat') or e.get('center',{}).get('lat');lo=e.get('lon') or e.get('center',{}).get('lon')
    if la is None:continue
    title=w[3:].split('#')[0]
    groups.setdefault(title, []).append({'n':n,'w':title,'la':la,'lo':lo,'area':e['type']!='node','com':commercial(t),'place':placeish(t),'id':e['type'][0]+str(e['id'])})

out=[]; review=[]; merged=[]; zeroed=[]; dropped=[]
for title, L in groups.items():
    if len(L) == 1 and title not in MULTI:
        o = L[0]; x = {'n':o['n'],'w':title,'la':round(o['la'],5),'lo':round(o['lo'],5)}
        if not disamb_ok(title, o['la'], o['lo']):
            x['z'] = 1; zeroed.append([title, o['n'], round(o['la'],4), round(o['lo'],4), '括弧の所在地と合わない'])
        out.append(x); continue
    # 同じ名前の点と面は先に1つにまとめる（同じ県の中。面を優先）。川・浜・港が何点にも分かれていても1行
    L.sort(key=lambda o: not o['area']); u = {}
    for o in L:
        k = (norm(o['n']), (where(o['la'], o['lo']) or ('',))[0])
        if k in u and (km(u[k], o) < 1 or k[1]):
            merged.append([title, o['n'], o['id'], '→', u[k]['id']])
            if o['com']: u[k]['com'] = True; u[k]['place'] = False   # 同名の1つでも店なら店扱い
            continue
        u.setdefault(k, o)
    L = list(u.values())
    if len(L) == 1 and title not in MULTI:
        o = L[0]; out.append({'n':o['n'],'w':title,'la':round(o['la'],5),'lo':round(o['lo'],5)}); continue
    multi = title in MULTI or (len(L) >= 3 and max(km(a, b) for a in L for b in L) > 5)
    for o in L: o['t'] = tier(o['n'], title); o['ok'] = disamb_ok(title, o['la'], o['lo'])
    if multi:
        L2 = [o for o in L if not o['com']]
        t0 = [o for o in L2 if o['t'] == 0 and o['ok'] and o['place']]
        win = t0[0] if len(t0) == 1 else None
        review.append({'w':title,'n':len(L),'dropped_shops':len(L)-len(L2),'keeps_popularity':win['n'] if win else None,
                       'points':[[o['n'],round(o['la'],4),round(o['lo'],4)] for o in L2][:30]})
    else:
        L2 = L
        P = [o for o in L if o['ok'] and not o['com']]   # 店・銀行・会社はブランド記事の人気を持たない
        cand = sorted([o for o in P if o['t'] < 2] or P, key=lambda o: (o['t'] != 0, not o['place'], o['t'], not o['area']))
        # 不一致だけ：全部が 5km 以内（同じ実体の別名、金閣寺↔鹿苑寺）なら従来どおり面を優先して人気を持たせる
        if cand and cand[0]['t'] == 2 and max(km(a, b) for a in L for b in L) > 5: cand = []
        win = cand[0] if cand else None
    kept = []
    for o in sorted(L2, key=lambda o: (o is not win, o['t'], not o['area'])):
        twin = next((k for k in kept if norm(k['n']) == norm(o['n']) and km(k, o) < 1), None)
        if twin: merged.append([title, o['n'], o['id'], '→', twin['id']]); continue
        kept.append(o)
        x = {'n':o['n'],'w':title,'la':round(o['la'],5),'lo':round(o['lo'],5)}
        if o is not win:
            if not o['place']: dropped.append([title, o['n'], '人気なしの店・ホテル・施設']); continue
            if re.match(r'第\S{1,4}番\s', o['n']) and not o['ok'] or (win and re.match(r'第\S{1,4}番\s', o['n']) and km(o, win) > 5):
                dropped.append([title, o['n'], '札所の写し（本物は別の場所）']); continue
            x['z'] = 1
            zeroed.append([title, o['n'], round(o['la'],4), round(o['lo'],4),
                           '散在する記事' if multi else '括弧の所在地と合わない' if not o['ok'] else '記事名と一致する別の点が人気を持つ' if win else '記事名と一致せず離れている'])
        out.append(x)
json.dump({'review_multi':review,'merged':merged,'zero_popularity':zeroed,'dropped':dropped}, open('same_title_report.json','w'), ensure_ascii=False, indent=1)
print('review', len(review), 'merged', len(merged), 'zero', len(zeroed))
print(len(out))
for o in out:
    r=where(o['la'],o['lo']);o['pr'],o['ct']=r if r else ('','')
json.dump(out,open('cand.json','w'),ensure_ascii=False)
print(sum(1 for o in out if not o['pr']),'no pref')
