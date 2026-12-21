# ~/work/<slug>/ の材料 → package.json（integrate.py に渡す1県ぶん一式）
#   python3 build.py <県コード>
# 材料（無いものは空として扱う。★は必須）:
#   ★pref.json(coords.py) ★kw.json(kwfin.py) ★off.json(offread.py) ★adr.json(adr.py) ★kwread.json(kwread.py)
#   ★muni_min.json / muni_fine.json(muni.py) label.json(label.py) why.json 見どころ {id:文}（定番以外の局も可） teiban.json 定番局 [id]（無ければ why.json の局） henkei.json(kwgen.py)
#   own.json 独自解説 {id:文}  haishi.json(haishi.py)  crop.json(crop.py)  notice.json(notice.py：通知と失効条目を外す)
#   extra.json 手直し: drop[id] names{id:局名} dclear[id] dcopy{id:元id} coord{id:[la,lo]} addr{id:住所} sdate{id:使用開始日}
#     rename[id](局名変更) date_fix{id:日付} rito[id](離島) yurai[id](郵頼のみ) key_lbl[市町村名](常に出す名前)
#     islands[{k,n,b}](離島ボタン) isl_main(本島の名前) fit_box[[s,w],[n,e]](初期表示の範囲) extra_mun{} haishi_drop[] haishi_keep[]
import math, re, unicodedata, ast
from fk import *
P = pref(); E = P.extra
offs = P.load('pref.json')
def opt(n, d): return P.load(n, d) if os.path.exists(P.f(n)) else d
why = opt('why.json', None)
if why is None and os.path.exists(P.f('why.py')):          # 旧形式 WHY={...}
    why = ast.literal_eval(open(P.f('why.py'), encoding='utf-8').read().split('=', 1)[1].strip())
why = {str(k): v for k, v in (why or {}).items()}
# 定番局は teiban.json（id の配列）。見どころ（why）とは独立（ZZ51/ZZ57：見どころから定番を推さない）。
#   作業フォルダの teiban.json → 無ければ tools/addpref/teiban/NN.json（公開中の名単を凍結したもの）→ どちらも無ければ止める。
#   定番ゼロの県は [] を明示して置く。
_tb = P.f('teiban.json') if os.path.exists(P.f('teiban.json')) else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'teiban', P.p2 + '.json')
if not os.path.exists(_tb): sys.exit(f'定番の名単がありません：{P.f("teiban.json")} を作る（定番ゼロなら [] と書く）')
TEIBAN = [str(x) for x in json.load(open(_tb, encoding='utf-8'))]
# --- 最寄駅（1km 以内・徒歩 = 距離×1.25/80m/分 切り上げ、2駅まで）---
ST = []
for g in json.load(open(SHARED + '/stations.json', encoding='utf-8')):
    for s in g['stations']: ST.append((g['name_kanji'], s['lat'], s['lon']))
def dist(a, b, c, d):
    p1, p2 = math.radians(a), math.radians(c); h = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(d - b) / 2) ** 2
    return 2 * 6371000 * math.asin(math.sqrt(h))
def near(la, lo):
    best = {}
    for n, a, b in ST:
        if abs(a - la) > .02 or abs(b - lo) > .025: continue
        d = dist(la, lo, a, b)
        if d <= 1000 and (n not in best or d < best[n]): best[n] = d
    return [[n, max(1, math.ceil(d * 1.25 / 80))] for n, d in sorted(best.items(), key=lambda x: x[1])[:2]]
def nm(s):   # （旧…）を消し、互換漢字を通常の字に
    s = re.sub(r'（旧[^）]*）', '', s)
    return ''.join(unicodedata.normalize('NFKC', c) if 0xF900 <= ord(c) <= 0xFAFF else c for c in s).strip()
NT = opt('notice.json', {'notices': [], 'stale': []})
drop = set(map(str, E.get('drop', []))) | set(map(str, NT['notices'])) | {str(x['id']) for x in NT['stale']}; BY = {str(o['id']): o for o in offs}
out = []; NEAR = {}; UNK = []
for o in offs:
    i = str(o['id'])
    if i in drop: continue
    if i in E.get('coord', {}): o['la'], o['lo'] = E['coord'][i]
    if 'la' not in o: sys.exit(f'NOCOORD {i} {o["n"]} → extra.json coord か drop')
    d = '' if int(i) in E.get('dclear', []) or i in map(str, E.get('dclear', [])) else o['d']
    if i in E.get('dcopy', {}): d = BY[str(E['dcopy'][i])]['d']
    e = {'id': o['id'], 'n': nm(E.get('names', {}).get(i, o['n'])), 'la': o['la'], 'lo': o['lo'],
         'a': P.addr(o), 's': E.get('sdate', {}).get(i, o['s']), 'au': o['au'], 'd': d, 'im': o['im']}
    out.append(e)
    nr = near(e['la'], e['lo'])
    if nr: NEAR[i] = nr
    if o['s'] == '2003年12月31日' and '不明' in o.get('bk', ''): UNK.append(o['id'])
ids = {str(o['id']) for o in out}
sel = lambda d: {k: v for k, v in d.items() if k in ids}
kw = P.load('kw.json'); adr = P.load('adr.json'); off = P.load('off.json'); muni = P.load('muni_min.json')
used = {w for k, v in kw.items() if k in ids for w in v.split()}
kr = P.load('kwread.json'); miss = sorted(used - set(kr))
if miss: sys.exit(f'kwread.json に無い語 {miss[:20]} → kwread.py をやり直す')
noread = sorted(ids - set(off)) + sorted(ids - set(adr['address']))
if noread: sys.exit(f'読みが無い局 {noread[:20]}')
mn = {f['properties']['name'] for f in muni['features']}
mnk = mn | {w[0] for w in P.wards}   # KEY_LBL には政令市名（区の親、例 22:浜松市・1:札幌市）も入れられる
pk = {'pref': P.code, 'offices': out, 'muni': muni, 'muni_fine': opt('muni_fine.json', None),
      'near': NEAR, 'own': sel({str(k): v for k, v in opt('own.json', {}).items()}), 'kw': sel(kw), 'why': sel(why),
      'crop': sel(opt('crop.json', {})), 'read_off': sel(off), 'read_adr': sel(adr['address']),
      'famous': [int(k) for k in TEIBAN if k in ids], 'henkei': [x for x in opt('henkei.json', []) if str(x) in ids],
      'rename': [x for x in E.get('rename', []) if str(x) in ids], 'unknown': UNK,
      'rito': [x for x in E.get('rito', []) if str(x) in ids], 'yurai': [x for x in E.get('yurai', []) if str(x) in ids],
      'date_fix': {str(k): v for k, v in E.get('date_fix', {}).items()},
      'label': {k: v for k, v in opt('label.json', {}).items() if k in mn}, 'key_lbl': [n for n in E.get('key_lbl', []) if n in mnk],
      'haishi': opt('haishi.json', []), 'kyuin': sel(opt('kyuin.json', {})), 'islands': E.get('islands'), 'isl_main': E.get('isl_main'), 'fit_box': E.get('fit_box'),
      'read_kw': {w: kr[w] for w in sorted(used)}, 'admin': adr['admin']}
bad = [k for k in pk['label'] if k not in mn] + [n for n in E.get('key_lbl', []) if n not in mnk]
if bad: print('WARN 市町村名が境界に無い:', bad)
P.save('package.json', pk)
print(P.name, '局', len(out), '(drop', len(drop), ') 定番', len(pk['famous']), '変形', len(pk['henkei']), '駅近データ', len(NEAR),
      '離島', len(pk['rito']), '廃止印', len(pk['haishi']), '切抜', len(pk['crop']), '独自解説', len(pk['own']), '日付不明', len(UNK))
