#!/usr/bin/env python3
"""駅・名所の読みを data/yomi.json に書く（ひらがなで打っても漢字の名前が、漢字で打ってもかなの駅が見つかるように。Alice 12-27「互通」）。
    python3 -I tools/places/yomi.py <utf_ken_all.csv> <sud.json> <osm_raw.json> [--check]
  読みの元（多い方が正しいとは限らないので、確かなものは全部「|」でつなぐ）
    1. 日本郵便の郵便番号データ（町名・市区町村名の読み。同じ都道府県の中だけで照合）と、このサイトの局名の読み
    2. OSM の name:ja-Hira（名所）
    3. 形態素解析（Sudachi core）。1 で決まらない時だけ
    4. yomi_fix.tsv：人が直したもの（最優先。「名前<TAB>都道府県番号か空<TAB>読み|読み」）
  data/yomi.json の s・l は places.json の s・l と同じ順。かなだけの名前は空文字。places.json を直したら必ず作り直す（split.js が件数を確かめる）。"""
import csv, json, os, re, sys
from collections import defaultdict
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
KANJI = re.compile(r'[\u4e00-\u9fff々]')
def hira(s): return ''.join(chr(ord(c) - 96) if 'ァ' <= c <= 'ヶ' else c for c in s)
def key(s): return re.sub(r'(?<=[\u4e00-\u9fff々])[ヶヵケがガ]', 'ケ', re.sub(r'(?<=[\u4e00-\u9fff々])[ノ之]', 'の', re.sub(r'[\s・･\-‐－]', '', s)))
PRE = {'新': ['しん'], '東': ['ひがし'], '西': ['にし'], '南': ['みなみ'], '北': ['きた'], '上': ['かみ'], '下': ['しも'], '中': ['なか'], '本': ['ほん'], '元': ['もと'], '大': ['おお'], '小': ['こ', 'お'],
  '京成': ['けいせい'], '京急': ['けいきゅう'], '京王': ['けいおう'], '京阪': ['けいはん'], '近鉄': ['きんてつ'], '西鉄': ['にしてつ'], '名鉄': ['めいてつ'], '名電': ['めいでん'], '東武': ['とうぶ'], '西武': ['せいぶ'], '山陽': ['さんよう'], '阪神': ['はんしん'], '阪急': ['はんきゅう'], '広電': ['ひろでん'], 'JR': ['じぇいあーる'], 'ＪＲ': ['じぇいあーる'], '京': ['きょう'],
  '武蔵': ['むさし'], '相模': ['さがみ'], '下総': ['しもうさ'], '上総': ['かずさ'], '安房': ['あわ'], '常陸': ['ひたち'], '下野': ['しもつけ'], '上州': ['じょうしゅう'], '甲斐': ['かい'], '信濃': ['しなの'], '越後': ['えちご'], '越中': ['えっちゅう'], '越前': ['えちぜん'], '若狭': ['わかさ'], '加賀': ['かが'], '能登': ['のと'], '飛騨': ['ひだ'], '美濃': ['みの'], '尾張': ['おわり'], '三河': ['みかわ'], '遠州': ['えんしゅう'], '駿河': ['するが'], '伊豆': ['いず'], '伊勢': ['いせ'], '伊賀': ['いが'], '近江': ['おうみ'], '山城': ['やましろ'], '大和': ['やまと'], '河内': ['かわち'], '和泉': ['いずみ'], '摂津': ['せっつ'], '丹波': ['たんば'], '丹後': ['たんご'], '但馬': ['たじま'], '播磨': ['はりま'], '播州': ['ばんしゅう'], '淡路': ['あわじ'], '紀伊': ['きい'], '因幡': ['いなば'], '伯耆': ['ほうき'], '出雲': ['いずも'], '石見': ['いわみ'], '備前': ['びぜん'], '備中': ['びっちゅう'], '備後': ['びんご'], '美作': ['みまさか'], '安芸': ['あき'], '周防': ['すおう'], '長門': ['ながと'], '阿波': ['あわ'], '讃岐': ['さぬき'], '伊予': ['いよ'], '土佐': ['とさ'], '筑前': ['ちくぜん'], '筑後': ['ちくご'], '筑豊': ['ちくほう'], '豊前': ['ぶぜん'], '豊後': ['ぶんご'], '肥前': ['ひぜん'], '肥後': ['ひご'], '日向': ['ひゅうが'], '大隅': ['おおすみ'], '薩摩': ['さつま'], '陸奥': ['むつ'], '津軽': ['つがる'], '南部': ['なんぶ'], '陸前': ['りくぜん'], '陸中': ['りくちゅう'], '岩手': ['いわて'], '羽前': ['うぜん'], '羽後': ['うご'], '岩代': ['いわしろ'], '磐城': ['いわき'], '会津': ['あいづ'], '奥州': ['おうしゅう'], '石狩': ['いしかり'], '十勝': ['とかち'], '渡島': ['おしま'], '日高': ['ひだか'], '北見': ['きたみ'], '釧路': ['くしろ'], '天塩': ['てしお'], '胆振': ['いぶり'], '安曇': ['あずみ'], '木曽': ['きそ'], '伊那': ['いな'], '頸城': ['くびき'], '郡上': ['ぐじょう'], '千歳': ['ちとせ'], '旭川': ['あさひかわ'], '市川': ['いちかわ'], '千葉': ['ちば'], '横浜': ['よこはま'], '川崎': ['かわさき'], '相武': ['そうぶ'], '高座': ['こうざ']}
SUF = {'前': ['まえ'], '駅前': ['えきまえ'], '口': ['ぐち'], '東口': ['ひがしぐち'], '西口': ['にしぐち'], '中央': ['ちゅうおう'], '温泉': ['おんせん'], '公園': ['こうえん'], '公園前': ['こうえんまえ'], '通': ['どおり'], '通り': ['どおり'], '大通': ['おおどおり'], '橋': ['ばし', 'はし'], '町': ['まち', 'ちょう'], '本町': ['ほんまち', 'ほんちょう'], '新町': ['しんまち'], '新田': ['しんでん'], '海岸': ['かいがん'], '市役所前': ['しやくしょまえ'], '役場前': ['やくばまえ'], '区役所前': ['くやくしょまえ'], '市': ['し'], '港': ['こう', 'みなと'], '空港': ['くうこう'], '湖': ['こ'], '湖畔': ['こはん'], '台': ['だい'], '丘': ['おか', 'がおか'], '学園': ['がくえん'], '大学前': ['だいがくまえ'], '高校前': ['こうこうまえ'], '病院前': ['びょういんまえ'], '神社前': ['じんじゃまえ'], '神宮': ['じんぐう'], '神宮前': ['じんぐうまえ'], '一丁目': ['いっちょうめ'], '二丁目': ['にちょうめ'], '三丁目': ['さんちょうめ'], '四丁目': ['よんちょうめ'], '五丁目': ['ごちょうめ'], '六丁目': ['ろくちょうめ'], '七丁目': ['ななちょうめ'], '八丁目': ['はっちょうめ'], '九丁目': ['きゅうちょうめ'], '東': ['ひがし'], '西': ['にし'], '南': ['みなみ'], '北': ['きた'], '川': ['がわ', 'かわ'], '山': ['やま'], '島': ['しま', 'じま'], '城': ['じょう'], '城跡': ['じょうあと', 'じょうせき'], '神社': ['じんじゃ'], '大社': ['たいしゃ'], '八幡宮': ['はちまんぐう'], '天満宮': ['てんまんぐう'], '東照宮': ['とうしょうぐう'], '古墳': ['こふん'], '灯台': ['とうだい'], '岬': ['みさき'], '滝': ['たき', 'のたき'], '美術館': ['びじゅつかん'], '博物館': ['はくぶつかん'], '動物園': ['どうぶつえん'], '植物園': ['しょくぶつえん'], '水族館': ['すいぞくかん'], '記念館': ['きねんかん'], '資料館': ['しりょうかん'], '大橋': ['おおはし'], '寺': ['じ', 'でら', 'てら'], '院': ['いん'], '宮': ['ぐう', 'のみや', 'みや'], '渓谷': ['けいこく'], '峡': ['きょう'], '高原': ['こうげん'], '岳': ['だけ', 'たけ'], '浜': ['はま'], '沼': ['ぬま'], '池': ['いけ'], '峠': ['とうげ'], '海水浴場': ['かいすいよくじょう'], '遺跡': ['いせき'], '庭園': ['ていえん'], '劇場': ['げきじょう'], '市場': ['いちば'], '大仏': ['だいぶつ'], '観音': ['かんのん'], 'ダム': ['だむ'], '駅': ['えき']}
END = [('町', 'ちょう'), ('町', 'まち'), ('村', 'むら'), ('村', 'そん'), ('市', 'し'), ('区', 'く')]
BAD = re.compile(r'ちょん|じょん|ぐぁん|うぉん|ぴょん|ちゅんあん')
def tidy(n, r):
    """機械的な読みの直し：記号の読み、〇〇前（ぜん→まえ）、一丁目、〇〇通り"""
    r = r.replace('きごう', '').replace('いちちょうめ', 'いっちょうめ')
    if n.endswith('前') and r.endswith('ぜん'): r = r[:-2] + 'まえ'
    if n.endswith(('通', '通り')) and r.endswith('とおり'): r = r[:-3] + 'どおり'
    if n.endswith('城') and r.endswith('じろ'): r = r[:-2] + 'じょう'
    return re.sub(r'[^\u3041-\u3096ー]', '', r)
def table(ken):
    T = defaultdict(lambda: defaultdict(set))
    def put(p, n, r):
        n = re.sub(r'（.*', '', n); r = re.sub(r'[（(].*', '', r)
        if not n or not r or '以下に' in n or '、' in n or '〜' in n: return
        T[p][key(n)].add(r)
        for a, b in END:
            if n.endswith(a) and r.endswith(b) and len(n) > 1: T[p][key(n[:-1])].add(r[:-len(b)])
    for x in csv.reader(open(ken, encoding='utf-8')):
        p = int(x[0][:2]); c, cr = x[7], hira(x[4]); put(p, x[8], hira(x[5]))
        m = re.match(r'(.+?郡)(.+)$', c); mr = re.match(r'(.+?ぐん)(.+)$', cr)
        if m and mr: put(p, m[2], mr[2]); put(p, m[1][:-1], mr[1][:-2])
        m = re.match(r'(.+?市)(.+区)$', c); mr = re.match(r'(.+?し)(.+く)$', cr)
        if m and mr: put(p, m[1], mr[1]); put(p, m[2], mr[2])
        elif not m: put(p, c, cr)
    src = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read(); dec = json.JSONDecoder()
    RO = dec.raw_decode(src[src.index('READ_OFF={') + 9:])[0]
    for m in re.finditer(r'const OFFICES(?:_(\d+))?=(?=\[)', src):
        p = int(m[1] or 26)
        for o in dec.raw_decode(src[m.end():])[0]:
            r = RO.get(str(o['id']))
            if r: put(int(p), o['n'], r)
    return T
def solve(n, p, T, deep=2):
    """表と、前後に付く語（近江・新・駅前など）から読みを組み立てる"""
    k = key(n); o = set(T[p].get(k, ()))
    if o or not deep: return o
    for a, rs in PRE.items():
        if k.startswith(a) and len(k) > len(a):
            for t in solve(k[len(a):], p, T, deep - 1): o |= {r + t for r in rs}
    if o: return o
    for a in sorted(SUF, key=len, reverse=True):
        if k.endswith(a) and len(k) > len(a):
            t = solve(k[:-len(a)], p, T, deep - 1)
            if t: return {x + r for x in t for r in SUF[a]}
    return o
def munis(ken):
    '''市区町村の読み：{県名+名前: 読み}。郡と島の名前は除く。政令市の区は「県名+市+区」に区だけの読み（Alice 2026-12-28：四日市市・廿日市市など約100が、かなで出なかった）'''
    raw = {}; w = defaultdict(list); o = {}
    for x in csv.reader(open(ken, encoding='utf-8')): raw[(x[6], x[7])] = hira(x[4])
    for (p, n), k in raw.items():
        g = re.match(r'(?!(?:大和郡山|郡山|蒲郡|小郡|郡上)市)(.+?郡|三宅島|八丈島)(.+[町村])$', n); c = re.match(r'(.+?市)(.+区)$', n)
        if c: w[(p, c[1])].append((c[2], k)); continue
        if g:
            n = g[2]
            i = {'三宅島': len('みやけじま'), '八丈島': len('はちじょうじま'), '北群馬郡': len('きたぐんまぐん')}.get(g[1]) or k.index('ぐん') + 2
            k = k[i:]
        o[p + {'檮原町': '梼原町'}.get(n, n)] = k
    for (p, c), v in w.items():
        z = os.path.commonprefix([k for _, k in v]); z = z[:z.rindex('し') + 1]; o[p + c] = z
        for n, k in v: o[p + c + n] = k[len(z):]
    return o
def main():
    ken, sud, osm = sys.argv[1:4]; check = '--check' in sys.argv
    P = json.load(open(os.path.join(ROOT, 'data', 'places.json'), encoding='utf-8')); S, L = json.load(open(sud)); T = table(ken)
    fix = {}
    f = os.path.join(HERE, 'yomi_fix.tsv')
    if os.path.exists(f):
        for l in open(f, encoding='utf-8'):
            l = l.rstrip('\n')
            if l and l[0] != '#': a = l.split('\t'); fix[(a[0], int(a[1]) if a[1] else 0)] = a[2].split('|')
    H = defaultdict(set)
    def walk(x):
        if isinstance(x, dict):
            t = x.get('tags', x)
            if isinstance(t, dict) and t.get('name') and t.get('name:ja-Hira'): H[t['name']].add(re.sub(r'[\s・]', '', hira(t['name:ja-Hira'])))
            for v in x.values(): walk(v)
        elif isinstance(x, list):
            for v in x: walk(v)
    walk(json.load(open(osm)))
    PN = {}
    for x in csv.reader(open(ken, encoding='utf-8')): PN[x[6]] = int(x[0][:2])
    weak = []; ys = []; yl = []; st = defaultdict(int)
    def pick(n, p, alt, kind):
        if (n, p) in fix: st[kind + ' 手直し'] += 1; return fix[(n, p)]
        if (n, 0) in fix: st[kind + ' 手直し'] += 1; return fix[(n, 0)]
        b = re.sub(r'[（〈(].*', '', n)
        if b != n and b: return pick(b, p, alt, kind)
        if not KANJI.search(n): return []
        o = sorted(solve(n, p, T)); a = [tidy(n, x) for x in alt]
        a = [x for x in dict.fromkeys(a) if x and not BAD.search(x)]
        st[kind + (' 公式の表' if o else ' 解析だけ')] += 1
        if not o: weak.append((kind, n, p, a)); return a[:3]
        return (o + [x for x in a if x not in o])[:4]
    for x in P['s']: v = S.get(x[0]); ys.append('|'.join(pick(x[0], x[1], [v[0], v[2]] if v else [], '駅')))
    for x in P['l']:
        p = next((v for k, v in PN.items() if x[1].startswith(k)), 0); v = L.get(x[0]); yl.append('|'.join(pick(x[0], p, sorted(H.get(x[0], [])) + ([v[0]] if v else []), '名所')) if (v or x[0] in H or x[4] > 0 or (x[0], 0) in fix) else '')
    print(dict(st), '読みなし 駅', sum(1 for a, x in zip(ys, P['s']) if not a and KANJI.search(x[0])), '名所', sum(1 for a, x in zip(yl, P['l']) if not a and KANJI.search(x[0])))
    json.dump(weak, open('/tmp/yomi/weak.json', 'w'), ensure_ascii=False) if os.path.isdir('/tmp/yomi') else None
    m = munis(ken); print('市区町村', len(m))
    if check: return
    json.dump({'s': ys, 'l': yl, 'm': m}, open(os.path.join(ROOT, 'data', 'yomi.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
main()
