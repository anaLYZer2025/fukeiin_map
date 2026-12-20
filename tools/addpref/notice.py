# 「お知らせ」条目（廃止・休止の通知）を探す → notice.json
#   python3 notice.py <県コード>   pref.json（fetch.py + coords.py）を読む。build.py と haishi.py が notice.json を使う。
# 日本郵便は廃止・休止のとき元の条目を直さず、別の detail id で通知を足す（元の条目は使用中に見える）。
# 規則（千葉スレッド 2026-12-20、/mnt/project-files/fukeiin/tools/notice/README.md）:
#   通知 = 本文（備考・説明・局名）に 廃止いたしました/廃止しました（廃止）か 押印を休止/休止いたします/休止しています/一時閉鎖/使用停止/取扱いなし（休止）
#   「再開情報」の通知は元の条目を生かす。局名に「旧」がある通知（旧〇〇支店の印）は対象外。
#   元の条目 = 同じ県・同じ正規化局名（括弧・郵便局・空白を除く）で、通知の日付（備考の最初の YYYY年M月D日）が使用開始より後。
# 結果：通知そのものも、失効した元の条目も局一覧から外す。廃止 → haishi.py の規則（300m 以内に使用中の局があれば出さない）、休止 → 必ず灰色の点「休止中」。
import re
from fk import *
P = pref(); offs = P.load('pref.json')
ABO = r'廃止いたしました|廃止しました'
SUS = r'押印を休止|休止いたします|休止しています|一時閉鎖|使用停止|取扱いなし'
def norm(n): return re.sub(r'[\s　]', '', re.sub(r'[（(][^）)]*[)）]', '', n).replace('郵便局', ''))
def ymd(s):
    m = re.search(r'(\d{4})年(\d{1,2})月(\d{1,2})日', s or '')
    return (int(m.group(1)), int(m.group(2)), int(m.group(3))) if m else None
def text(o): return ' '.join([o['n'], o.get('bk', ''), o.get('d', '')])
notices = []
# 一覧で「廃止」と出ている条目（abolished.json）も通知として扱う：移転・改称の通知が元の局名で載ることが多い（仙台上杉六・東佐沼）
for o in P.load('abolished.json', []):
    m = re.match(r'(\d{4})/(\d{1,2})/(\d{1,2})', o.get('ab', ''))
    notices.append({'id': o['id'], 'n': o['n'], 'nn': norm(o['n']), 'kind': '廃止', 'date': tuple(map(int, m.groups())) if m else ymd(o.get('bk', '')), 'list': 1})
for o in offs:
    t = text(o)
    if re.search(ABO, t): kind = '廃止'
    elif re.search(SUS, t): kind = '休止'
    elif '再開' in t and '再開情報' in o.get('bk', ''): kind = '再開'
    else: continue
    notices.append({'id': o['id'], 'n': o['n'], 'nn': norm(o['n']), 'kind': kind, 'date': ymd(o.get('bk', '')) or ymd(o.get('s', ''))})
nids = {x['id'] for x in notices}
stale = []
for o in offs:
    if o['id'] in nids: continue
    s0 = ymd(o.get('s', '')) or (0, 0, 0)
    for b in notices:
        if b['kind'] == '再開' or '旧' in b['n'] or b['nn'] != norm(o['n']) or not b['date'] or b['date'] <= s0: continue
        if any(c['kind'] == '再開' and c['nn'] == b['nn'] and c['date'] and c['date'] > b['date'] for c in notices): continue
        y, m, d = b['date']
        stale.append({'id': o['id'], 'n': o['n'], 'di': b['id'], 'kind': b['kind'], 'ab': f'{y}年{m}月{d}日'}); break
# 元の条目が見つからない通知（稲井(使用停止) のように通知だけが残る局）は、通知そのものを失効条目として扱う
hit = {x['di'] for x in stale}
for b in notices:
    if b.get('list') or b['kind'] == '再開' or b['id'] in hit or '旧' in b['n']: continue
    y, m, d = b['date'] or (0, 0, 0)
    stale.append({'id': b['id'], 'n': b['n'], 'di': b['id'], 'kind': b['kind'], 'ab': f'{y}年{m}月{d}日' if y else '', 'self': 1, 'y': y})
for x in notices: print('NOTICE', x['kind'], x['id'], x['n'], x['date'])
for x in stale: print('STALE ', x['kind'], x['id'], x['n'], '← 通知', x['di'], x['ab'])
P.save('notice.json', {'notices': sorted(x['id'] for x in notices if not x.get('list')), 'stale': stale})
print('通知', len(notices), '失効した元の条目', len(stale), '（通知と失効条目は build で局一覧から外れる）')
