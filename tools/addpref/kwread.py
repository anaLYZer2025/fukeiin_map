# 図案キーワードの読み → kwread.json（この県の語すべて。integrate は READ_KW に無い語だけ足す）
#   python3 kwread.py <県コード>   優先：kwread_fix.txt（語=よみ）＞ 公開中の READ_KW ＞ 自動（pykakasi＋接尾語の規則）
# 以前の落とし穴（無い語だけ出力 → integrate 後に再実行すると読みが消える）は、全語を出すことで解消。
import re, pykakasi
from fk import *
P = pref()
kk = pykakasi.kakasi()
def pk(s): return ''.join(x['hira'] for x in kk.convert(s))
RK = Index().obj('READ_KW')
kw = P.load('kw.json')
words = sorted({w for v in kw.values() for w in v.split()})
fix = dict(l.strip().split('=', 1) for l in P.lines('kwread_fix.txt'))
out = {}; auto = []
for w in words:
    if w in fix: out[w] = fix[w]; continue
    if w in RK: out[w] = RK[w]; continue
    r = pk(w).replace('ゖ', 'が')
    t = re.search(r'[ぁ-ゖ]+$', w)   # pykakasi doubles okurigana sometimes: 火祭り → ひまつりり
    if t and r.endswith(t.group() * 2) and not w.endswith(t.group() * 2): r = r[:-len(t.group())]
    if w != '湖' and '湖' in w: r = r.replace('みずうみ', 'こ')
    if '岳' in w: r = r.replace('がく', 'だけ')
    if w.endswith('形') and len(w) > 1: r = re.sub(r'(かたち|けい|がた)$', 'がた', r)
    if w.endswith('橋') and not w.endswith('大橋') and len(w) > 1: r = re.sub(r'はし$', 'ばし', r)
    if w.endswith('川') and len(w) > 1: r = re.sub(r'かわ$', 'がわ', r)
    if w.endswith('港') and len(w) > 1: r = re.sub(r'みなと$', 'こう', r)
    if w.endswith('島') and len(w) > 1 and not re.search(r'(あわ|め|お|と|よ|ふく|こ)しま$', r): r = re.sub(r'しま$', 'じま', r)
    out[w] = r; auto.append(w)
P.save('kwread.json', out)
for w in auto: print(w, out[w])
print(len(out), '語、うち自動', len(auto), '（上の一覧を確認し、違うものを kwread_fix.txt に）')
