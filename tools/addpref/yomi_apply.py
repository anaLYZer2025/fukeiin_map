# 公開中の県の局名読み（READ_OFF・data/readings.json office）を日本郵便 局所検索の公式読みに合わせる
#   python3 yomi_apply.py <yomi.json> [--check]    yomi.json = {県コード: {局名: よみ}}（yomi_crawl.js をブラウザで実行して作る）
# 公式読みが複数ある名前（同名局）と、局所検索に無い局は今の読みのまま。差分は一覧で出す。
import json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from fk import Index, REPO
Y = json.load(open(sys.argv[1], encoding='utf-8')); CHECK = '--check' in sys.argv
X = Index(); RO = X.obj('READ_OFF'); ch = {}; miss = {}
for p, names in Y.items():
    head = 'const OFFICES=' if p == '26' else f'const OFFICES_{p}='
    offs = X.get(head)
    for o in offs:
        n = re.sub(r'（.*?）|\(.*?\)', '', o['n']).strip(); y = names.get(n)          # 完全一致だけ（男木島 と 男木島簡易 は別の局）
        if not y: miss.setdefault(p, []).append(n); continue
        if '|' in y: continue
        cur = RO.get(str(o['id']))
        if cur != y: ch[str(o['id'])] = (p, n, cur, y)
for i, (p, n, a, b) in sorted(ch.items(), key=lambda x: (int(x[1][0]), x[0])): print(p, i, n, a, '→', b)
print('変更', len(ch), '公式読みなし', {k: len(v) for k, v in miss.items()})
if not CHECK and ch:
    for i, (p, n, a, b) in ch.items(): RO[i] = b
    X.put_obj('READ_OFF', RO); X.save()
    rp = os.path.join(REPO, 'data/readings.json'); rd = json.load(open(rp, encoding='utf-8'))
    for i, (p, n, a, b) in ch.items(): rd['office'][i] = b
    open(rp, 'w', encoding='utf-8').write(json.dumps(rd, ensure_ascii=False, indent=0))
