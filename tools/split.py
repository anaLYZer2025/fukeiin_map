# index.html のデータを「軽い全国索引＋県ごとの詳細＋図案キーワード」に分ける（按需加载の準備。ZZ58 返信、Alice 2026-12-20 承認）
#   python3 tools/split.py [out]     既定 out = /tmp/split。いまは書き出しと大きさの報告だけ（index.html は変えない）
# 出力:
#   idx.json            全国索引 [[id, 局名, 緯度, 経度, 県コード, 市区町村]]  → ページに埋め込む（全国の点・局名検索・現在地・マイリストの点）
#   read_off.json       局名の読み                                         → ページに埋め込む
#   pref/NN.json        県の詳細：offices[{id,a,s,au,d,im}] と id ごとの near/why/own/crop/read_adr、県の集合、MUNI（粗い境界）
#   kw.json             図案キーワード MOTIF_KW / MOTIF_CP / READ_KW       → 「図案で探す」を初めて開くときに読む
import sys, os, re, json, gzip
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'addpref'))
import fk
from pkgdef import ID_OBJ, ID_SET
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/split'
os.makedirs(OUT + '/pref', exist_ok=True)
X = fk.Index(); P = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'addpref', 'prefs.json'), encoding='utf-8'))
dump = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
def put(name, v):
    t = dump(v); open(os.path.join(OUT, name), 'w', encoding='utf-8').write(t)
    return len(t.encode()), len(gzip.compress(t.encode(), 6))
MUNI_RE = re.compile(r'^(?:.+?郡)?(.+?[市区町村])')
def muni(pref_name, a):
    a = a[len(pref_name):] if a.startswith(pref_name) else a
    m = re.match(r'^(.+?市)(.+?区)?', a)
    if m and m.group(1) and not re.match(r'^.+?郡', a): return m.group(1) + (m.group(2) or '')
    m = MUNI_RE.match(a); return m.group(1) if m else ''
OBJ = {k: X.obj(c) for k, c in ID_OBJ.items()}; SET = {k: set(map(str, X.set(c))) for k, c in ID_SET.items()}
DF = X.obj('DATE_FIX'); idx = []; rep = []; tot = [0, 0]
for m in re.finditer(r'const OFFICES(?:_(\d+))?=', X.h):
    n = int(m.group(1) or 26); offs = X.get(m.group(0)); ids = {str(o['id']) for o in offs}; pn = P[str(n)]['name']
    for o in offs: idx.append([o['id'], o['n'], round(o['la'], 5), round(o['lo'], 5), n, muni(pn, o.get('a', ''))])
    d = {'pref': n, 'offices': [{k: v for k, v in o.items() if k not in ('n', 'la', 'lo')} for o in offs]}
    for k in ('near', 'own', 'why', 'crop', 'read_adr'): d[k] = {i: v for i, v in OBJ[k].items() if i in ids}
    for k, s in SET.items(): d[k] = sorted(int(i) for i in s if i in ids)
    d['date_fix'] = {i: v for i, v in DF.items() if i in ids}
    try: d['muni'] = X.get(f'MUNI[{n}]=')
    except Exception: d['muni'] = None
    r, g = put(f'pref/{n:02d}.json', d); rep.append((pn, len(offs), r, g)); tot[0] += r; tot[1] += g
ri, gi = put('idx.json', idx); rr, gr = put('read_off.json', OBJ['read_off'])
rk, gk = put('kw.json', {'kw': OBJ['kw'], 'cp': OBJ['cp'], 'read_kw': X.obj('READ_KW')})
raw = len(X.h.encode()); gz = len(gzip.compress(X.h.encode(), 6))
L = ['# データ分割の大きさ（KB、gzip はローカルで圧縮した見積もり）', '', f'いまの index.html: {raw//1000} / gzip {gz//1000}', '',
     '| ファイル | 生 | gzip |', '|---|---|---|', f'| idx.json（{len(idx)} 局） | {ri//1000} | {gi//1000} |', f'| read_off.json | {rr//1000} | {gr//1000} |',
     f'| kw.json | {rk//1000} | {gk//1000} |', f'| pref/*.json 合計（{len(rep)} 県） | {tot[0]//1000} | {tot[1]//1000} |', '', '| 県 | 局 | 生 | gzip |', '|---|---|---|---|']
L += [f'| {a} | {b} | {c//1000} | {d//1000} |' for a, b, c, d in sorted(rep, key=lambda x: -x[3])]
open(os.path.join(OUT, 'REPORT.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n'); print('\n'.join(L))
