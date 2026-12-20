# 旧エントリ探し：公式一覧は図案改正・移転のあとも古い局を残すことがある（同じ局名・古い使用開始日・備考に 図案改正/移転）。
#   python3 dups.py <県コード>   同名の局 / 120m 以内の2局 / 備考の気になる語 を表示。落とすものは extra.json の drop へ
import json, math, re
from fk import *
P = pref(); offs = P.load('pref.json')
def km(a, b): return 6371 * math.hypot(math.radians(b['la'] - a['la']), math.radians(b['lo'] - a['lo']) * math.cos(math.radians(a['la'])))
def nm(s): return re.sub(r'（.*?）|\(.*?\)', '', s).strip()
by = {}
for o in offs: by.setdefault(nm(o['n']), []).append(o)
print('== 同名'); [print(' ', n, [(o['id'], o['s'], o['bk'][:30]) for o in v]) for n, v in by.items() if len(v) > 1]
print('== 120m 以内')
xs = [o for o in offs if 'la' in o]
for i, a in enumerate(xs):
    for b in xs[i + 1:]:
        if abs(a['la'] - b['la']) < .002 and km(a, b) < .12: print(' ', a['id'], a['n'], a['s'], '|', b['id'], b['n'], b['s'], round(km(a, b) * 1000), 'm')
print('== 備考')
for o in offs:
    if re.search(r'図案改正|移転|改称|名称変更|局名変更|旧(?:局|デザイン|図案)|廃止|郵頼のみ|臨時', o.get('bk', '') + o['n']): print(' ', o['id'], o['n'], o['s'], ' '.join(o.get('bk', '').split())[:80])
print('== 局名の（旧…）は build で自動で消す')
