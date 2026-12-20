# 局名の読み → off.json。優先：off_fix.txt（局名=よみ）＞ 公式読み yomi（局所検索、coords.py）＞ 自動（町名・市名＋接尾語・pykakasi）。
# 鳥取で比べた結果（12-20）：公式読みは 125局中 122 にあり、手で直した読みのうち 11 が公式と違った（散岐さんき・豊実とよみ・生山しょうやま…）→ 公式を正とする。
#   python3 offread.py <県コード>   出力の auto 行を目で見て、違うものを off_fix.txt に書いて再実行
# pykakasi は寺じ・城じょう・宿しゅく・園えん などをよく間違える（愛知は約300件手直し）。
import csv, re, pykakasi
from fk import *
P = pref(); S = SHARED + '/'
kk = pykakasi.kakasi()
def pk(s): return ''.join(x['hira'] for x in kk.convert(s))
towns = {}; CITY = {}
for r in latest_rows(P):
    t = re.sub(r'[一二三四五六七八九十]+丁目$', '', r[8]); k = hira(r[9].split(' ')[0])
    if t and k: towns.setdefault(t, k)
    m = strip_gun(r[5]); mk = hira(r[6]); mk = re.sub(r'^.*?ぐん', '', mk) if gun_split(r[5]) else mk
    for wn, wr in P.wards:
        if m.startswith(wn) and m != wn:
            CITY.setdefault(wn[:-1], wr[:-1]); m = m[len(wn):]; mk = mk[len(wr):]
    if m[-1] in '市町村区' and len(m) > 2:
        CITY.setdefault(m[:-1], mk[:-1] if m[-1] == '市' else re.sub(r'(ちょう|まち|そん|むら|く)$', '', mk))
SUF = [('駅前', 'えきまえ'), ('駅南口', 'えきみなみぐち'), ('駅東口', 'えきひがしぐち'), ('駅西口', 'えきにしぐち'), ('駅北口', 'えききたぐち'),
       ('北口', 'きたぐち'), ('南口', 'みなみぐち'), ('簡易', 'かんい'), ('中央通', 'ちゅうおうどおり'), ('中央', 'ちゅうおう'), ('本町', 'ほんまち'),
       ('新町', 'しんまち'), ('南', 'みなみ'), ('北', 'きた'), ('東', 'ひがし'), ('西', 'にし'), ('通', 'どおり'), ('内', 'ない'), ('駅', 'えき'),
       ('港', 'こう'), ('一', 'いち'), ('二', 'に'), ('三', 'さん')]
def town(s): return towns.get(s) or CITY.get(s)
def reading(n):
    t = town(n)
    if t: return t, 'town'
    for c in sorted(CITY, key=len, reverse=True):
        if n.startswith(c) and len(n) > len(c):
            rest = n[len(c):]; t = town(rest)
            if t: return CITY[c] + t, 'city+town'
            for s, r in SUF:
                if rest == s: return CITY[c] + r, 'city+suf'
                if rest.endswith(s) and town(rest[:-len(s)]): return CITY[c] + town(rest[:-len(s)]) + r, 'city+town+suf'
            return CITY[c] + pk(rest), 'city+auto'
    for s, r in SUF:
        if n.endswith(s) and town(n[:-len(s)]): return town(n[:-len(s)]) + r, 'town+suf'
    return pk(n), 'auto'
fix = dict(l.strip().split('=', 1) for l in P.lines('off_fix.txt'))
out = {}; SRC = []
for x in P.load('pref.json'):
    n = re.sub(r'（.*?）|【.*?】|\(.*?\)', '', x['n']); r, src = reading(n)
    if x.get('yomi'): r, src = x['yomi'], 'JP'          # 日本郵便 局所検索の公式読み（coords.py が取る）を優先
    if n in fix: r, src = fix[n], 'FIX'
    out[str(x['id'])] = r.replace('ゖ', 'が'); SRC.append(src)
    print(x['id'], n, out[str(x['id'])], src)
from collections import Counter
print('読みの出どころ', dict(Counter(SRC)), '（auto は全部目で確認）')
bad = [(k, v) for k, v in out.items() if re.search(r'[^ぁ-んー]', v)]
P.save('off.json', out); print(len(out), 'ひらがな以外を含む:', bad)
