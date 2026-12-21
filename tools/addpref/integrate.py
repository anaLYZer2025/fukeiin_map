# package.json（build.py が作る）を fukeiin_map に組み込む。何度実行しても同じ結果（冪等）。
#   python3 integrate.py <県コード> [package.json] [--check]
# その県の古いデータ（局ID・市町村名・廃止印 p=県コード）をすべて取り除いてから新しいデータを入れる。
# 全国共通の辞書（READ_KW 語の読み、readings.json の kw/admin）は「無い語を足すだけ」で消さない。
# --check: 書き込まず、変わる定数の件数だけ表示（export → integrate --check で「変更なし」なら冪等）
import json, os, re, sys
from fk import *
from pkgdef import *

args = [a for a in sys.argv[1:] if not a.startswith('--')]
CHECK = '--check' in sys.argv
P = Pref(args[0])
assert P.code != 26, '京都府は TSV（const OFFICES）なので対象外'
pk = json.load(open(args[1] if len(args) > 1 else P.f('package.json'), encoding='utf-8'))
assert pk['pref'] == P.code
X = Index(); before = X.h
changes = []

def note(name, a, b):
    if a != b:
        changes.append(name)

# ---- この県が「持っている」もの ----
OFF_HEAD = f'const OFFICES_{P.code}='
old_offs = X.get(OFF_HEAD) if X.has(OFF_HEAD) else []
old_muni = X.get(f'MUNI[{P.code}]=') if X.has(f'MUNI[{P.code}]=') else {'features': []}
haishi = X.obj('HAISHI')
own_ids = {str(o['id']) for o in old_offs} | {str(o['id']) for o in pk['offices']} \
    | {str(h['id']) for h in haishi if h['p'] == P.code} | {str(h['id']) for h in pk.get('haishi', [])}
new_ids = {str(o['id']) for o in pk['offices']}

# ---- 消える局の記録（マイリストの履歴を守る：ZZ37）----
# 旧データにあって新データに無い局は data/archive/NN.json に全項目を残す（元の ID で引ける。灰点の有無と無関係）
import datetime
gone = [o for o in old_offs if str(o['id']) not in new_ids]
back = [str(o['id']) for o in pk['offices']]
ap = os.path.join(REPO, 'data/archive', P.p2 + '.json')
arch = json.load(open(ap, encoding='utf-8')) if os.path.exists(ap) else {}
arch0 = json.dumps(arch, sort_keys=True)
for o in gone:
    arch.setdefault(str(o['id']), {**o, 'removed': datetime.date.today().isoformat()})
for i in back:
    arch.pop(i, None)          # 戻ってきた局は記録から外す
if gone:
    print('REMOVED（局一覧から消える局。data/archive に記録、マイリストの履歴は残す）:', [(o['id'], o['n']) for o in gone])
if json.dumps(arch, sort_keys=True) != arch0:
    changes.append(f'data/archive/{P.p2}.json')
    if not CHECK:
        os.makedirs(os.path.dirname(ap), exist_ok=True)
        open(ap, 'w', encoding='utf-8').write(json.dumps(arch, ensure_ascii=False, indent=0))

# ---- 局データ ----
line = cdump(pk['offices'])
if X.has(OFF_HEAD):
    if X.get(OFF_HEAD) != pk['offices']:
        note('OFFICES', 0, 1); X.put(OFF_HEAD, line)
else:
    i = X.h.index('const OFFICES_25='); X.h = X.h[:i] + OFF_HEAD + line + ';\n' + X.h[i:]; changes.append('OFFICES(new)')
m = re.search(r'const DATA=\{[^}]*\}', X.h)
if not re.search(r'[{,]%d:OFFICES_%d\b' % (P.code, P.code), m.group(0)):
    X.h = X.h[:m.end() - 1] + f',{P.code}:OFFICES_{P.code}' + X.h[m.end() - 1:]; changes.append('DATA')
MH = f'MUNI[{P.code}]='
if X.has(MH):
    if X.get(MH) != pk['muni']:
        note('MUNI', 0, 1); X.put(MH, cdump(pk['muni']))
else:
    i = X.h.index('MUNI[25]='); X.h = X.h[:i] + MH + cdump(pk['muni']) + ';\n' + X.h[i:]; changes.append('MUNI(new)')

# ---- 局IDがキーの辞書・集合 ----
def put_id_obj(const, add, keys):
    d = X.obj(const); old = {k: v for k, v in d.items() if k in keys}
    rest = {k: v for k, v in d.items() if k not in keys}
    if old == add and list(old) == list(add):
        return            # 変化なし → 書き換えない（差分ゼロ）
    note(const, old, add)
    X.put_obj(const, dict(list(add.items()) + list(rest.items())))
for k, c in ID_OBJ.items():
    if k == 'cp' and 'cp' not in pk:
        continue          # MOTIF_CP は tools/motif_cp.js で作り直す
    if k == 'kyuin' and 'kyuin' not in pk:
        print('WARN package に kyuin が無い（古い package）→ KYUIN はそのまま。kyuin.py → build.py をやり直すこと'); continue
    put_id_obj(c, {str(i): v for i, v in pk.get(k, {}).items()}, own_ids)
for k, c in ID_SET.items():
    s = X.set(c); old = sorted(i for i in s if str(i) in own_ids); add = [int(i) for i in pk.get(k, [])]
    if sorted(old) == sorted(add):
        continue
    note(c, old, sorted(add))
    X.put_set(c, add + [i for i in s if str(i) not in own_ids])
# DATE_FIX は JS 風 {817:'1990年3月30日'}
df = X.obj('DATE_FIX'); old = {k: v for k, v in df.items() if k in own_ids}
if old != pk.get('date_fix', {}):
  note('DATE_FIX', old, pk.get('date_fix', {}))
  X.put_obj('DATE_FIX', {**{k: v for k, v in df.items() if k not in own_ids}, **pk.get('date_fix', {})}, js=True)

# ---- 市町村名がキー（「県コード:名前」なので他県の同名市町村とぶつからない）----
PFXK = f'{P.code}:'
put_id_obj('LABEL_POS', {PFXK + n: v for n, v in pk.get('label', {}).items()}, {k for k in X.obj('LABEL_POS') if k.startswith(PFXK)})
kl = X.set('KEY_LBL'); old = [n for n in kl if n.startswith(PFXK)]; add = [PFXK + n for n in pk.get('key_lbl', [])]
if sorted(old) != sorted(add):
  note('KEY_LBL', old, 1)
  X.put_set('KEY_LBL', [n for n in kl if not n.startswith(PFXK)] + add)

# ---- 廃止印 ----
old = [h for h in haishi if h['p'] == P.code]
if old != pk.get('haishi', []):
  note('HAISHI', old, 1)
  X.put_obj('HAISHI', pk.get('haishi', []) + [h for h in haishi if h['p'] != P.code])

# ---- 県ごとの設定（離島ボタン・地図の範囲） ----
for k, c in PER_PREF_JS.items():
    d = X.obj(c); o = d.get(str(P.code)); n = pk.get(k)
    if o == n:
        continue
    note(c, o, n)
    d = {kk: v for kk, v in d.items() if kk != str(P.code)}
    if n is not None:
        d[str(P.code)] = n
    X.put_obj(c, dict(sorted(d.items(), key=lambda kv: int(kv[0]))), js=True)

# ---- 全国共通の語の読み：無い語だけ足す ----
rk = X.obj('READ_KW'); add = {w: r for w, r in pk.get('read_kw', {}).items() if w not in rk}
diff = {w: (rk[w], r) for w, r in pk.get('read_kw', {}).items() if w in rk and rk[w] != r}
if diff:
    print('INFO READ_KW 既存の読みと違う語（既存を残す。直すなら手で）:', list(diff.items())[:20])
if add:
    changes.append(f'READ_KW +{len(add)}'); X.put_obj('READ_KW', {**add, **rk})

# ---- data/ のファイル ----
files = {}
files[f'data/{P.slug}_fukeiin_offices.json'] = json.dumps(pk['offices'], ensure_ascii=False, indent=0)
if pk.get('muni_fine'):
    files[f'data/muni/{P.p2}.json'] = cdump(pk['muni_fine'])
rp = os.path.join(REPO, 'data/readings.json'); rd = json.load(open(rp, encoding='utf-8'))
for sec, k in (('office', 'read_off'), ('address', 'read_adr')):
    rd[sec] = {**{i: v for i, v in pk.get(k, {}).items()}, **{i: v for i, v in rd[sec].items() if i not in own_ids}}
for w, r in pk.get('read_kw', {}).items():
    rd['kw'].setdefault(w, r)
for w, r in pk.get('admin', {}).items():
    rd['admin'].setdefault(w, r)
files['data/readings.json'] = json.dumps(rd, ensure_ascii=False, indent=0)
for fn, k in (('data/motif_kw.json', 'kw'), ('data/motif_cp.json', 'cp')):
    if k not in pk:
        continue
    p = os.path.join(REPO, fn); d = json.load(open(p, encoding='utf-8'))
    d = {**{i: v for i, v in d.items() if i not in own_ids}, **pk[k]}
    files[fn] = json.dumps(d, ensure_ascii=False, indent=0)
for fn, t in files.items():
    p = os.path.join(REPO, fn)
    if os.path.exists(p) and json.loads(open(p, encoding='utf-8').read()) == json.loads(t):
        continue
    changes.append(fn)
    if not CHECK:
        open(p, 'w', encoding='utf-8').write(t)

print(P.name, '局', len(pk['offices']), '変更:', ', '.join(changes) if changes else 'なし')
if not CHECK:
    X.save()
