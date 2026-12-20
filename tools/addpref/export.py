# 公開中（index.html）の1県ぶんを package.json に書き出す。
#   python3 export.py <県コード> [出力先]   既定: ~/work/<slug>/package.live.json
# 用途: ①integrate の再実行テスト（export → integrate で何も変わらないこと） ②公開中の県を直すときの出発点
import json, os, sys
from fk import *
from pkgdef import *
P = pref(); X = Index()
assert P.code != 26, '京都府は TSV（const OFFICES）なので対象外'
offs = X.get(f'const OFFICES_{P.code}=')
ids = {str(o['id']) for o in offs}
muni = X.get(f'MUNI[{P.code}]=')
mnames = {f['properties']['name'] for f in muni['features']}
pk = {'pref': P.code, 'offices': offs, 'muni': muni}
fine = os.path.join(REPO, 'data/muni', P.p2 + '.json')
pk['muni_fine'] = json.load(open(fine, encoding='utf-8')) if os.path.exists(fine) else None
for k, c in ID_OBJ.items():
    pk[k] = {i: v for i, v in X.obj(c).items() if i in ids}
for k, c in ID_SET.items():
    pk[k] = [i for i in X.set(c) if str(i) in ids]
pk['date_fix'] = {i: v for i, v in X.obj('DATE_FIX').items() if i in ids}
K = f'{P.code}:'
pk['label'] = {n[len(K):]: v for n, v in X.obj('LABEL_POS').items() if n.startswith(K)}
pk['key_lbl'] = [n[len(K):] for n in X.set('KEY_LBL') if n.startswith(K)]
pk['haishi'] = [h for h in X.obj('HAISHI') if h['p'] == P.code]
for k, c in PER_PREF_JS.items():
    pk[k] = X.obj(c).get(str(P.code))
rd = json.load(open(os.path.join(REPO, 'data/readings.json'), encoding='utf-8'))
used = {w for v in pk['kw'].values() for w in v.split()} | {w for v in pk['cp'].values() for w in v.split()}
RK = X.obj('READ_KW')
pk['read_kw'] = {w: RK[w] for w in sorted(used) if w in RK}
pk['admin'] = {}
out = sys.argv[2] if len(sys.argv) > 2 else P.f('package.live.json')
json.dump(pk, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print(out, {k: len(v) if hasattr(v, '__len__') else v for k, v in pk.items()})
