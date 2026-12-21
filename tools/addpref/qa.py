#!/usr/bin/env python3
"""Automatic quality check for built prefecture packages (data only, no index.html).

usage: python3 tools/addpref/qa.py [N ...] [--out REPORT.md]
  N = prefecture numbers; default = every pref that has ~/work/<slug>/package.json
  reads  ~/work/<slug>/package.json (FK_WORK overrides ~/work)
  writes a Markdown report (default: stdout) and exits 1 if any ERROR.

ERROR = must fix before integrate; WARN = look at it once (may be fine).
Checks: coordinates (bbox, inside its municipality, duplicates), names/ids,
description or own text present, image name, 定番 ids + reasons, 変形 / 離島 ids,
island-looking addresses not in 離島, readings (hiragana only, doubled endings),
search keywords (empty / sentence junk / too many), 廃止印 entries, labels.
"""
import json, os, re, sys, math

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.environ.get('FK_WORK', os.path.expanduser('~/work'))
PREFS = json.load(open(os.path.join(HERE, 'prefs.json')))

HIRA = re.compile(r'^[ぁ-ゖー・ 　|]+$')
# a reading may keep digits/latin/punctuation (live data does: 国道9号線, KDDI…) but never kanji or katakana
NOT_READ = re.compile(r'[一-鿿々〆ァ-ヺ]')
# sentence fragments left by the auto keyword step (a real name rarely contains these)
JUNK = re.compile(r'[、」「（）()]|を結|を望|を背|ました|ている|ととも|背景|遠景|遠望|^.{2,}(から|より|など|して|した|の中)$')
# address words that usually mean a ferry/air-only island (bridged islands are NOT 離島)
ISLAND_ADDR = re.compile(r'隠岐郡|鹿児島県大島郡|奄美市|鹿児島県熊毛郡|西之表市|鹿児島郡十島村|鹿児島郡三島村|薩摩川内市(里町|上甑|下甑|鹿島町)|'
                         r'対馬市|壱岐市|五島市|南松浦郡|小値賀|佐渡市|粟島|飛島|利尻|礼文|奥尻|天売|焼尻|'
                         r'笠岡市(北木|白石|真鍋|高島|六島)|鳥羽市(答志|菅島|神島|坂手)|大崎上島|宮島町|似島|阿多田|'
                         r'見島|大津島|日振島|弓削|新居浜市大島|姫島村|保戸島|島浦町|佐世保市黒島町|宇久町')


def pip(x, y, ring):
    inside = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i][0], ring[i][1]
        xj, yj = ring[j][0], ring[j][1]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi + 1e-15) + xi:
            inside = not inside
        j = i
    return inside


def in_geom(lo, la, g):
    polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    for poly in polys:
        if pip(lo, la, poly[0]) and not any(pip(lo, la, h) for h in poly[1:]):
            return True
    return False


def dist_m(a, b):
    dy = (a[0] - b[0]) * 111000
    dx = (a[1] - b[1]) * 111000 * math.cos(math.radians(a[0]))
    return math.hypot(dx, dy)


def nearest_border_m(lo, la, g):
    best = 1e9
    polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    for poly in polys:
        for x, y in poly[0][::2]:
            best = min(best, dist_m((la, lo), (y, x)))
    return best


def check(n):
    info = PREFS[str(n)]
    slug = info['slug']
    pk = json.load(open(os.path.join(WORK, slug, 'package.json')))
    E, W = [], []
    offs = pk['offices']
    ids = {str(o['id']) for o in offs}
    s0, w0, n0, e0 = info['bbox']

    # ids / names
    seen = {}
    for o in offs:
        if str(o['id']) in seen:
            E.append(f"id 重複 {o['id']}")
        seen[str(o['id'])] = o
    names = {}
    for o in offs:
        names.setdefault(o['n'], []).append(o['id'])
    for nm, l in names.items():
        if len(l) > 1:
            E.append(f"局名重複 {nm} {l}")

    # municipality polygons
    feats = {}
    for f in (pk.get('muni_fine') or pk.get('muni') or {}).get('features', []):
        feats.setdefault(f['properties'].get('name'), []).append(f['geometry'])
    allg = [g for gs in feats.values() for g in gs]

    pts = []
    for o in offs:
        i = o['id']
        la, lo = o.get('la'), o.get('lo')
        if la is None or lo is None:
            E.append(f"座標なし {i} {o['n']}")
            continue
        if not (s0 - 0.05 <= la <= n0 + 0.05 and w0 - 0.05 <= lo <= e0 + 0.05):
            E.append(f"県の範囲外 {i} {o['n']} {la},{lo}")
        elif allg and not any(in_geom(lo, la, g) for g in allg):
            d = min(nearest_border_m(lo, la, g) for g in allg)
            (W if d < 300 else E).append(f"県の陸地の外 {i} {o['n']} 境界から約{int(d)}m（海沿いなら可）")
        else:
            mun = [m for m in feats if m and m in o['a']]
            if mun:
                m = max(mun, key=len)
                if not any(in_geom(lo, la, g) for g in feats[m]):
                    d = min(nearest_border_m(lo, la, g) for g in feats[m])
                    if d > 500:
                        W.append(f"住所の市町村の外 {i} {o['n']}（{m}、境界から約{int(d)}m）")
        pts.append((la, lo, i, o['n']))
        if not (o.get('d') or '').strip() and str(i) not in pk.get('own', {}):
            W.append(f"図案説明なし {i} {o['n']}")
        if not o.get('im'):
            W.append(f"画像なし（公式にも無い。カードは画像なしで表示） {i} {o['n']}")
        elif not re.match(r"^\d+_\S+\.(jpg|jpeg|png|gif)$", o['im'], re.I):
            E.append(f"画像名 {i} {o['n']} {o.get('im')!r}")
    pts.sort()
    for a in range(len(pts)):
        for b in range(a + 1, len(pts)):
            if pts[b][0] - pts[a][0] > 0.001:
                break
            if dist_m(pts[a], pts[b]) < 25:
                W.append(f"ほぼ同じ位置 {pts[a][2]} {pts[a][3]} / {pts[b][2]} {pts[b][3]}")

    # 定番 / 変形 / 離島 / 郵頼
    why = pk.get('why', {})
    for i in pk.get('famous', []):
        if str(i) not in ids:
            E.append(f"定番の id が局にない {i}")
        if not (why.get(str(i)) or '').strip():
            E.append(f"定番の理由なし {i}")
    for k in ('henkei', 'rito', 'yurai'):
        for i in pk.get(k, []):
            if str(i) not in ids:
                E.append(f"{k} の id が局にない {i}")
    rito = {str(i) for i in pk.get('rito', [])}
    for o in offs:
        if ISLAND_ADDR.search(o['a']) and str(o['id']) not in rito:
            W.append(f"島の住所なのに離島なし {o['id']} {o['n']} {o['a']}")
    if pk.get('islands') and not pk.get('fit_box'):
        E.append("islands があるのに fit_box なし")

    # readings
    for i, r in pk.get('read_off', {}).items():
        if not r or NOT_READ.search(r):
            E.append(f"局名の読み {i} {r!r}")
        elif not HIRA.match(r):
            W.append(f"局名の読みに数字・英字 {i} {r!r}")
    for w, r in pk.get('read_kw', {}).items():
        if not r or NOT_READ.search(r):
            E.append(f"図案語の読み {w}={r!r}")
            continue
        tail = re.search(r'[ぁ-ゖ]+$', w)
        if tail and len(tail.group()) <= 3 and r.endswith(tail.group() * 2) and not w.endswith(tail.group() * 2):
            W.append(f"読みの語尾が重複？ {w}={r}")
    for i, r in pk.get('read_adr', {}).items():
        if not r or NOT_READ.search(r):
            E.append(f"住所の読み {i} {r!r}")

    # keywords
    kw = pk.get('kw', {})
    for o in offs:
        ws = (kw.get(str(o['id'])) or '').split()
        if not ws:
            W.append(f"検索語なし {o['id']} {o['n']}")
            continue
        bad = [x for x in ws if len(x) >= 4 and JUNK.search(x)]
        if bad:
            W.append(f"検索語に文の断片 {o['id']} {o['n']}: {' '.join(bad[:4])}")
        if len(ws) > 16:
            W.append(f"検索語が多すぎ {o['id']} {o['n']} ({len(ws)})")

    # 廃止印
    for h in pk.get('haishi', []):
        if str(h.get('id')) in ids:
            E.append(f"廃止印と使用中の局が同じ id {h['id']}")
        if h.get('la') is None:
            E.append(f"廃止印に座標なし {h.get('id')} {h.get('n')}")
        if not (h.get('ab') or '').strip():
            E.append(f"廃止印に日付なし {h.get('id')} {h.get('n')}")
        if h.get('la') is not None:   # 廃止印の座標は GSI の住所検索：市町村がずれていないか
            mun = [m for m in feats if m and m in (h.get('a') or '')]
            if mun:
                m = max(mun, key=len)
                if not any(in_geom(h['lo'], h['la'], g) for g in feats[m]):
                    d = min(nearest_border_m(h['lo'], h['la'], g) for g in feats[m])
                    if d > 500:
                        W.append(f"廃止印が住所の市町村の外 {h['id']} {h['n']}（{m}、境界から約{int(d)}m）→ extra coord")
        for o in offs:
            if o['n'] == h.get('n') and h.get('la') is not None and o.get('la') is not None \
                    and dist_m((o['la'], o['lo']), (h['la'], h['lo'])) < 2000:
                W.append(f"廃止印と同名の使用中局が近い（図案改正なら haishi_drop）{h['id']} {h['n']}")
                break

    # labels
    for m in pk.get('label', {}):
        if feats and m not in feats:
            W.append(f"ラベルの市町村が境界データにない {m}")

    stats = dict(局=len(offs), 定番=len(pk.get('famous', [])), 変形=len(pk.get('henkei', [])),
                 離島=len(rito), 廃止印=len(pk.get('haishi', [])), 独自解説=len(pk.get('own', {})),
                 日付不明=len(pk.get('unknown', [])))
    return info['name'], stats, E, W


def main():
    args = sys.argv[1:]
    out = None
    if '--out' in args:
        k = args.index('--out'); out = args[k + 1]; del args[k:k + 2]
    nums = [int(a) for a in args] or [int(k) for k, v in PREFS.items()
                                       if os.path.exists(os.path.join(WORK, v['slug'], 'package.json'))]
    lines = ['# 県データ自動チェック', '', '| 県 | 局 | 定番 | 変形 | 離島 | 廃止印 | 独自解説 | 日付不明 | ERROR | WARN |',
             '|---|---|---|---|---|---|---|---|---|---|']
    detail, nerr = [], 0
    for n in sorted(nums):
        name, st, E, W = check(n)
        nerr += len(E)
        lines.append(f"| {n} {name} | " + ' | '.join(str(v) for v in st.values()) + f" | {len(E)} | {len(W)} |")
        if E or W:
            detail += ['', f'## {n} {name}'] + [f'- ERROR {x}' for x in E] + [f'- WARN {x}' for x in W]
    text = '\n'.join(lines + detail) + '\n'
    if out:
        open(out, 'w').write(text)
        print(f'{out}: {len(nums)} 県, ERROR {nerr}')
    else:
        print(text)
    sys.exit(1 if nerr else 0)


if __name__ == '__main__':
    main()
