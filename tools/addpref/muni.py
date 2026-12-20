# 市町村の境界
#   python3 muni.py <県コード> [細かさ TOL 既定 0.0005、北海道 0.0015]
#   muni_min.json  = 粗い版（index.html の MUNI[N]：名前・範囲・点の数え上げ用）… smartnews-smri s0010
#   muni_fine.json = 細かい版（data/muni/NN.json：#pref-N で読み込んで線を描く）… niiyz（島はリングごとに別ポリゴン）
# 区割りが変わった市（浜松市 2024 など）は ~/work/<slug>/N03_override.geojson（国土数値情報 N03 の新しい年版）を置くと両方それを使う。
# 確認（必須）：海岸線・島に沿っているか（粗すぎる線は不可）。名前は「〇〇郡〇〇町」「〇〇市〇〇区」。
import json, glob, os, sys
from shapely.geometry import shape, Polygon
from fk import *
P = pref(); S = SHARED + '/'
TOL = float(sys.argv[2]) if len(sys.argv) > 2 else (0.0015 if P.code == 1 else 0.0005)
ov = P.f('N03_override.geojson')
def name_of(p):
    if not p.get('N03_004') or p['N03_004'] == '所属未定地': return None
    n = p.get('N03_003') or ''
    if n.endswith('支庁') or n.endswith('振興局'): n = ''
    return n + p['N03_004']
def fc(feats):
    out = {'type': 'FeatureCollection', 'features': []}
    for n, ps in feats.items():
        g = {'type': 'Polygon', 'coordinates': ps[0]} if len(ps) == 1 else {'type': 'MultiPolygon', 'coordinates': ps}
        out['features'].append({'type': 'Feature', 'geometry': g, 'properties': {'name': n}})
    return out
def ring(q, grid=None):
    r = []
    for x, y in q.exterior.coords:
        pt = [round(round(x / grid) * grid, 4), round(round(y / grid) * grid, 4)] if grid else [round(x, 4), round(y, 4)]
        if not r or r[-1] != pt: r.append(pt)
    if r[0] != r[-1]: r.append(r[0])
    return r if len(r) >= 4 else None
# 粗い版
src = json.load(open(ov if os.path.exists(ov) else S + f'N03_{P.p2}.json', encoding='utf-8'))
feats = {}
for f in src['features']:
    n = name_of(f['properties'])
    if not n: continue
    g = shape(f['geometry'])
    for q in (list(g.geoms) if g.geom_type == 'MultiPolygon' else [g]):
        if q.area < 6e-6: continue
        q = Polygon(q.exterior).simplify(0.0007 if q.area > 1e-3 else 0.0003)
        if q.is_empty: continue
        r = ring(q, 0.0005)
        if r: feats.setdefault(n, []).append([r])
P.save('muni_min.json', fc(feats))
print('coarse', len(feats), sorted(feats))
# 細かい版
files = [ov] if os.path.exists(ov) else sorted(glob.glob(S + f'jcg/geojson/{P.p2}/*.json'))
feats = {}
for fn in files:
    for f in json.load(open(fn, encoding='utf-8'))['features']:
        n = name_of(f['properties'])
        if not n: continue
        gj = f['geometry']; polys = [gj['coordinates']] if gj['type'] == 'Polygon' else gj['coordinates']
        for rg in [r for pc in polys for r in pc]:      # 島はリングごとに別ポリゴン
            if len(rg) < 4: continue
            q = Polygon(rg)
            if not q.is_valid: q = q.buffer(0)
            for q in (list(q.geoms) if q.geom_type == 'MultiPolygon' else [q]):
                if q.area < 3e-6: continue
                q = Polygon(q.exterior).simplify(TOL if q.area > 1e-2 else TOL * 0.4)
                if q.is_empty or q.geom_type != 'Polygon': continue
                r = ring(q)
                if r: feats.setdefault(n, []).append([r])
P.save('muni_fine.json', fc(feats))
print('fine', len(feats), 'TOL', TOL, '差（粗い版にだけある名前／細かい版にだけある名前）:',
      sorted(set(x['properties']['name'] for x in P.load('muni_min.json')['features']) ^ set(feats)))
