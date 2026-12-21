# 旧印（以前の図案）→ kyuin.json（index.html の KYUIN：使用中の局ID → 以前の図案の一覧。カード「以前の図案（n）」）
#   python3 kyuin.py <県コード>                 加県：abolished.json・pref.json・haishi.json（作業フォルダ）→ kyuin.json（build.py が package に入れる）
#   python3 kyuin.py <県コード> --live <abo.json> 公開中の県：fetch.py と同じ形の廃止条目 → index.html の KYUIN を直接書き換え（この県の局IDぶんだけ）
# 規則（Alice 2026-12-21：同じ局が図案を変えた・改称/移転した時の古い図案。廃止局（灰点）とは別）：
#   灰点（HAISHI）に出ている条目・成田国際空港*・画像の無い条目は対象外。1つの局に決まらない条目は付けない（AMB を表示）。
#   R1 局名が同じ（（旧…）・全角半角・ヶ/ケ を無視）
#   R2 住所の末尾が同じ、かつ（今の局の使用開始が廃止日の3日前以降 or 名前の片方がもう片方を含む）※同じビルの別の局（江東新砂/新東京）を拾わない
#   R3 同じ市区町村で、今の局の使用開始が廃止日の 0〜7日後（金曜廃止→月曜開始の移転・改称）
#   R4 （座標がある時だけ）120m 以内の使用中の局がちょうど1つ
#   手直し：extra.json kyuin_drop [旧ID] / kyuin_add {旧ID: 今の局ID}
# 表示用：{"i": 旧ID, "n": 旧局名（今と違う時だけ）, "ab": "YYYY年M月"（使用終了。使用開始日は当てにならないので出さない）, "im": 画像}
import json, math, re, sys, unicodedata, datetime
from fk import *

def N(s): return unicodedata.normalize('NFKC', s or '').replace(' ', '').replace('ヶ', 'ケ').replace('ヵ', 'カ')
def nm(s): return re.sub(r'\(旧[^)]*\)', '', N(s)).replace('郵便局', '')
def adk(a):
    a = re.sub(r'[\s‐－―ー−-]', '-', N(a)); a = re.sub(r'\(.*?\)', '', a); return a[-10:]
def muni(a):
    a = re.sub(r'^(東京都|北海道|(?:京都|大阪)府|.{2,3}県)', '', N(a))
    m = re.match(r'(.+?郡.+?[町村]|.+?市.+?区|.+?[市区町村])', a); return m.group(1) if m else a[:4]
def dt(s):
    m = re.search(r'(\d{4})[年./](\d{1,2})[月./](\d{1,2})', s or ''); return datetime.date(*map(int, m.groups())) if m else None
def km(a, b): return 6371 * math.hypot(math.radians(b['la'] - a['la']), math.radians(b['lo'] - a['lo']) * math.cos(math.radians(a['la'])))

def match(abo, act, haishi_ids, extra=None):
    """abo: 廃止条目（id n a ab im [la lo]）、act: 使用中の局（id n a s [la lo]）→ ({今の局ID: [旧…]}, 報告行)"""
    E = extra or {}; drop = set(map(str, E.get('kyuin_drop', []))); add = {str(k): str(v) for k, v in E.get('kyuin_add', {}).items()}
    BY = {str(a['id']): a for a in act}; out = {}; rep = []
    for o in abo:
        i = str(o['id']); ab = dt(o.get('ab'))
        if i in haishi_ids or i in drop or N(o['n']).startswith('成田国際空港') or not o.get('im') or not ab:
            continue
        if i in add: c = [('手動', BY[add[i]])]
        else:
            c = [('R1', a) for a in act if nm(a['n']) == nm(o['n'])]
            if not c:
                c = [('R2', a) for a in act if adk(a['a']) == adk(o['a']) and (
                    (dt(a.get('s')) and (dt(a['s']) - ab).days >= -3) or nm(a['n']) in nm(o['n']) or nm(o['n']) in nm(a['n']))]
            if not c:
                c = [('R3', a) for a in act if muni(a['a']) == muni(o['a']) and dt(a.get('s')) and 0 <= (dt(a['s']) - ab).days <= 7]
            if not c and 'la' in o:
                c = [('R4', a) for a in act if 'la' in a and km(o, a) < .12]
        if len(c) != 1:
            rep.append(f"{'AMB' if c else 'NONE'} {i} {o['n']} {o['ab']} {' / '.join(a['n'] for _, a in c)}"); continue
        r, a = c[0]
        e = {'i': o['id'], 'ab': f'{ab.year}年{ab.month}月', 'im': o['im']}
        if nm(o['n']) != nm(a['n']): e['n'] = re.sub(r'（旧[^）]*）', '', o['n']).strip()
        out.setdefault(str(a['id']), []).append((ab, e))
        rep.append(f"OK {r} {i} {o['n']} {o['ab']} → {a['id']} {a['n']}")
    return {k: [e for _, e in sorted(v, key=lambda x: x[0], reverse=True)] for k, v in sorted(out.items(), key=lambda x: int(x[0]))}, rep

if __name__ == '__main__':
    P = pref()
    FX = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'kyuin_fix.json'), encoding='utf-8')).get(str(P.code), {})
    for k in ('kyuin_drop', 'kyuin_add'):
        if k in FX: P.extra[k] = P.extra.get(k, [] if k == 'kyuin_drop' else {}) + FX[k] if k == 'kyuin_drop' else {**FX[k], **P.extra.get(k, {})}
    if '--live' in sys.argv:
        abo = json.load(open(sys.argv[sys.argv.index('--live') + 1], encoding='utf-8'))
        X = Index()
        if P.code == 26:   # 京都府は TSV
            act = []
            for l in open(os.path.join(REPO, 'data/kyoto_fukeiin_offices.tsv'), encoding='utf-8'):
                c = l.rstrip('\n').split('\t')
                if c[0].isdigit(): act.append({'id': int(c[0]), 'n': c[1], 'la': float(c[2]), 'lo': float(c[3]), 'a': c[4], 's': c[5]})
        else:
            act = X.get(f'const OFFICES_{P.code}=')
        hids = {str(h['id']) for h in X.obj('HAISHI')} | {str(h.get('di')) for h in X.obj('HAISHI') if h.get('di')}
        res, rep = match(abo, act, hids, P.extra)
        print('\n'.join(rep))
        ids = {str(a['id']) for a in act}
        K = X.obj('KYUIN'); new = {k: v for k, v in K.items() if k not in ids}; new.update(res)
        new = dict(sorted(new.items(), key=lambda x: int(x[0])))
        if new != K: X.put_obj('KYUIN', new); X.save()
        print(P.name, '以前の図案', sum(len(v) for v in res.values()), '件 /', len(res), '局')
    else:
        abo = P.load('abolished.json', []); act = P.load('pref.json')
        NT = P.load('notice.json', {'notices': [], 'stale': []})
        skip = set(map(str, NT['notices'])) | {str(x['id']) for x in NT['stale']}
        act = [o for o in act if str(o['id']) not in skip]
        hids = {str(h['id']) for h in P.load('haishi.json', [])} | {str(h.get('di')) for h in P.load('haishi.json', []) if h.get('di')} | skip
        res, rep = match(abo, act, hids, P.extra)
        print('\n'.join(rep))
        P.save('kyuin.json', res)
        print(P.name, '以前の図案', sum(len(v) for v in res.values()), '件 /', len(res), '局 → kyuin.json（AMB/NONE は必要なら extra.json kyuin_add / kyuin_drop）')
