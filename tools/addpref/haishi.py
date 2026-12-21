# 廃止印（灰色の点）→ haishi.json（index.html の HAISHI、p=県コード）
#   python3 haishi.py <県コード>   abolished.json（fetch・coords が作る）と pref.json を読む
# 規則（Alice / GPT ZZ22, 2026-12-19）：
#   落とす：使用中の局が 120m 以内（＝図案改正・移転・同じ局）／備考が図案改正・改称で使用中の局が 1km 以内／成田国際空港*
#   残す：改称の疑いだけのもの（公式の改称・移転記録が出るまで残す）
#   手直し：extra.json の haishi_drop [id] / haishi_keep [id] / coord {id:[la,lo]}（廃止局の座標は GSI の住所なので必ず住所と見比べる）
import unicodedata, math, re
from fk import *
P = pref(); act = P.load('pref.json'); abo = P.load('abolished.json', [])
X = Index()
others = [o for k in re.findall(r'const OFFICES_(\d+)=', X.h) if int(k) != P.code for o in X.get(f'const OFFICES_{k}=')]
NT = P.load('notice.json', {'notices': [], 'stale': []})
skip = set(map(str, NT['notices'])) | {str(x['id']) for x in NT['stale']}
allact = [o for o in act if 'la' in o and str(o['id']) not in skip] + others   # 使用中の局（通知・失効条目は除く）
def km(a, b): return 6371 * math.hypot(math.radians(b['la'] - a['la']), math.radians(b['lo'] - a['lo']) * math.cos(math.radians(a['la'])))
def nm(s): return re.sub(r'（旧[^）]*）', '', s).strip()
fix = P.extra.get('coord', {}); kd = set(map(str, P.extra.get('haishi_drop', []))); kk = set(map(str, P.extra.get('haishi_keep', [])))
def adrkey(a):   # 住所の末尾で比べる（全角/ハイフン/空白の差と、県名の重複などは無視）
    a = unicodedata.normalize('NFKC', a or '')
    a = re.sub(r'[\s‐－―ー−-]', '-', a)
    return a[-10:]

out = []
NDI = {str(x['di']) for x in NT['stale']}
for o in abo:
    i = str(o['id'])
    if i in NDI:
        print('DROP', i, o['n'], '通知条目（元の条目の灰点が代わりに出る）'); continue
    if i in fix: o['la'], o['lo'] = fix[i]
    if 'la' not in o: print('NOCOORD', i, o['n'], o['a']); continue
    near = sorted(((km(o, a), a) for a in allact if abs(a['la'] - o['la']) < .02), key=lambda x: x[0])
    d0 = near[0] if near else (99, None)
    why = ''
    if d0[0] < .12: why = f'使用中 {d0[1]["n"]} {round(d0[0]*1000)}m'
    elif re.search(r'図案改正|改称|名称変更|局名変更|移転', o.get('bk', '')) and d0[0] < 1: why = f'備考 {re.sub("<[^>]+>", "", o["bk"])[:20]} / {d0[1]["n"]} {round(d0[0]*1000)}m'
    elif o['n'].startswith('成田国際空港'): why = '成田国際空港'
    elif any(a['n'] == o['n'] and adrkey(a.get('a')) == adrkey(o.get('a')) for a in allact):
        why = '同名・同住所の使用中局（図案改正。座標は GSI と局地図の差）'
    if i in kd: why = why or '手動 drop'
    if i in kk: why = ''
    m = re.match(r'(\d{4})/(\d{1,2})/(\d{1,2})', o.get('ab', ''))
    ab = f'{m.group(1)}年{int(m.group(2))}月{int(m.group(3))}日' if m else o.get('ab', '')
    print('DROP' if why else 'KEEP', i, o['n'], ab, why or (f'最寄りの使用中 {d0[1]["n"]} {round(d0[0]*1000)}m' if d0[1] else ''))
    if not why:
        out.append({'p': P.code, 'id': o['id'], 'n': nm(o['n']), 'la': o['la'], 'lo': o['lo'], 'a': P.addr(o), 'ab': ab, 'im': o['im'], 'd': o['d']})
# 「お知らせ」で失効した元の条目（notice.py）：廃止は 300m 以内に使用中の局が無ければ灰点、休止は必ず灰点（st 休止、公式ページは通知 di）
BYID = {str(o['id']): o for o in act}
review = []
for x in NT['stale']:
    o = BYID[str(x['id'])]; i = str(x['id'])
    if i in fix: o['la'], o['lo'] = fix[i]
    live = [a for a in allact if abs(a['la'] - o['la']) < .02]
    d0 = min((km(o, a), a['n']) for a in live) if live else (99, '')
    if x.get('self') and i not in kk:   # 通知だけで元の条目が無い：推定しない（ZZ37）。公式の最新通知と所在地を確かめて haishi_keep / drop
        print('REVIEW', i, o['n'], x['kind'], x['ab'], '通知だけ。所在地と最新の休止・再開・廃止通知を確認 → extra.json haishi_keep（休止中として表示）か drop'); review.append(i); continue
    if x['kind'] == '廃止' and d0[0] < .3 and i not in kk:
        print('DROP', i, o['n'], x['ab'], f'通知 {x["di"]} / 使用中 {d0[1]} {round(d0[0]*1000)}m'); continue
    e = {'p': P.code, 'id': o['id'], 'di': x['di'], 'n': nm(o['n']), 'la': o['la'], 'lo': o['lo'], 'a': P.addr(o), 'ab': x['ab'], 'im': o['im'], 'd': o['d']}
    if x['kind'] == '休止': e['st'] = '休止'
    print('KEEP', i, o['n'], x['kind'], x['ab'], '通知', x['di']); out.append(e)
P.save('haishi.json', out); print('HAISHI', len(out), 'of', len(abo), '／待复核', review)
