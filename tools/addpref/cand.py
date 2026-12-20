# 定番局・変形印の入選／落選候補表 → ~/work/<slug>/candidates.md（NOTES に付け、GPT が抽査する：ZZ37）
#   python3 cand.py <県コード> [package.json]   build.py の後に実行
# 入選＝why.json にある局（見どころつき）。落選候補＝図案キーワードに名所らしい語（寺・神社・城・橋・滝・公園・温泉・祭り…）がある、
# または駅に近い／局名が観光地名なのに入選していない局。全部ではなく「迷うもの」を目立たせる表。
import re
from fk import *
P = pref(); pk = json.load(open(sys.argv[2] if len(sys.argv) > 2 else P.f('package.json'), encoding='utf-8'))
fam = set(map(str, pk['famous'])); hk = set(map(str, pk['henkei'])); why = pk['why']; kw = pk['kw']
SIGHT = re.compile(r'寺|神社|神宮|城|橋|滝|渓谷|峡|温泉|公園|庭園|祭|灯台|古墳|遺跡|世界遺産|国宝|重要文化財|名勝|天然記念物|岬|湖|富士山|五重塔|大仏')
rows_in, rows_out = [], []
for o in pk['offices']:
    i = str(o['id']); k = kw.get(i, ''); hits = sorted(set(SIGHT.findall(k + ' ' + o['d'])))
    line = f"| {i} | {o['n']} | {' '.join(hits)} | {o['d'][:40]} |"
    if i in fam: rows_in.append(f"| {i} | {o['n']} | {why.get(i, '')[:50]} |")
    elif len(hits) >= 2: rows_out.append(line)
hd = '| id | 局 | 名所らしい語 | 図案説明 |\n|---|---|---|---|\n'
out = f"""# {P.name} 定番局・変形印 候補表

基準（Alice 2026-12-18、全国共通、割合の目標なし）：次のどれか1つを満たせば定番局。
1. 代表的な名所と直接つながる（距離は 1 の種類の確認にだけ使う）
2. 印そのものに強い地方色・歴史・収集価値がある
3. 局そのものが独特（場所・建物・歴史・訪問体験）

## 入選 {len(rows_in)} / {len(pk['offices'])} 局（{round(100*len(rows_in)/max(1,len(pk['offices'])))}%。割合は目安でなく異常の目印）
| id | 局 | 見どころ |
|---|---|---|
""" + '\n'.join(rows_in) + f"""

## 落選のうち迷うもの（名所らしい語が2つ以上）{len(rows_out)} 局 — 落とした理由を一言ずつ
{hd}""" + '\n'.join(rows_out) + f"""

## 変形印 {len(hk)} 局（外框の基本形が円で、一部だけ出っ張るものは数えない）
""" + ', '.join(f"{o['id']} {o['n']}" for o in pk['offices'] if str(o['id']) in hk) + '\n'
open(P.f('candidates.md'), 'w', encoding='utf-8').write(out); print(P.f('candidates.md'), '入選', len(rows_in), '迷う落選', len(rows_out), '変形', len(hk))
