# 図案語の表記ゆれ（MOTIF_EQ）の候補を出す。新しい県のキーワードを入れたら実行して、新しい組を目で確認してから index.html の MOTIF_EQ に足す。
#   pip install sudachipy sudachidict_core
#   python3 tools/addpref/motif_eq.py [index.html] > /tmp/eq_new.txt
# 規則（tools/regress/MOTIF_EQ.md）：辞書の正規形が同じ＋読みが同じ語だけ。既存の組にない語だけ出す。
import json, re, sys
from sudachipy import Dictionary
s = open(sys.argv[1] if len(sys.argv) > 1 else 'index.html').read()
kw = json.loads(re.search(r'const MOTIF_KW\s*=\s*(\{.*?\});\n', s, re.S).group(1))
R = json.loads(re.search(r'const READ_KW\s*=\s*(\{.*?\});?\n', s, re.S).group(1))
EQ = json.loads(re.search(r'const MOTIF_EQ=(\[.*?\]\]);\n', s).group(1))
kata = lambda x: ''.join(chr(ord(c) + 96) if 'ぁ' <= c <= 'ゖ' else c for c in x)
have = {kata(w) for g in EQ for w in g}
SYN = json.loads(re.sub(r'/\*.*?\*/', '', s[s.find('const SYN=') + 10:s.find(';\n', s.find('const SYN='))]).replace("'", '"'))
syng = {kata(w): i for i, g in enumerate(SYN) for w in g}
NO = set('勝負 推薦 阿諛 風車 五月 光 小町 舞子 温故 谿風 発条 瓶 谷地 姥捨 エッグ ebri 当て 門出 小躍り'.split())  # 確認済みの除外（MOTIF_EQ.md）
t = Dictionary().create() if not hasattr(Dictionary, "tokenizer") else Dictionary().tokenizer()
rd = lambda w: {kata(x) for x in R[w].split('|')} if w in R else ({kata(w)} if re.fullmatch(r'[ぁ-ゖァ-ヺー]+', w) else {''.join(m.reading_form() for m in t.tokenize(w))})
G = {}
for w in {w for v in kw.values() for w in v.split()}:
    ms = t.tokenize(w)
    if len(ms) != 1 or ms[0].part_of_speech()[0] != '名詞': continue
    G.setdefault(ms[0].normalized_form(), set()).add(w)
for nf, ws in sorted(G.items()):
    nr = {''.join(m.reading_form() for m in t.tokenize(nf))}
    ws = [w for w in ws if rd(w) & nr]
    if nf in NO or not re.search(r'[ぁ-ヺ一-龥]', nf): continue
    if len({syng.get(kata(w)) for w in ws} | {syng.get(kata(nf))}) == 1 and kata(nf) in syng: continue  # SYN で同じ組
    if len({kata(w) for w in ws} | {kata(nf)}) < 2: continue
    new = [w for w in ws if kata(w) not in have]
    if new: print(nf, '|', ' '.join(sorted(ws)), '| 新:', ' '.join(new))
