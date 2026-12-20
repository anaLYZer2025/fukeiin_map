# 加県パイプライン共通：県の設定・作業フォルダ・index.html の定数の読み書き
# 使い方: from fk import *  （各スクリプトは argv[1] = 県コード）
import json, os, re, sys

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
WORK = os.path.expanduser(os.environ.get('FK_WORK', '~/work'))      # 県ごとの中間ファイル（git に入れない）
SHARED = os.path.join(WORK, '_shared')                               # latest.csv / stations.json / N03 など共通入力
PREFS = json.load(open(os.path.join(os.path.dirname(__file__), 'prefs.json'), encoding='utf-8'))


class Pref:
    def __init__(self, code):
        self.code = int(code)
        self.p2 = f'{self.code:02d}'
        i = PREFS[str(self.code)]
        self.name, self.kana, self.slug = i['name'], i['kana'], i['slug']
        self.wards = [tuple(w) for w in i.get('wards', [])]          # 政令市 [(市名, よみ)]（静岡県は2つ）
        self.bbox = i.get('bbox')                                     # (s,w,n,e) OSM 取得用
        self.D = os.path.join(WORK, self.slug) + '/'
        os.makedirs(self.D, exist_ok=True)
        os.makedirs(SHARED, exist_ok=True)
        x = self.f('extra.json')
        self.extra = json.load(open(x, encoding='utf-8')) if os.path.exists(x) else {}

    def f(self, name):
        return self.D + name

    def load(self, name, default=None):
        p = self.f(name)
        if not os.path.exists(p):
            if default is not None:
                return default
            sys.exit(f'missing {p}')
        return json.load(open(p, encoding='utf-8'))

    def save(self, name, obj, indent=0):
        json.dump(obj, open(self.f(name), 'w', encoding='utf-8'), ensure_ascii=False, indent=indent)

    def lines(self, name):
        """手直しファイル（語=よみ など）。無ければ空。# から後はコメント"""
        p = self.f(name)
        if not os.path.exists(p):
            return []
        return [l.split('#')[0].rstrip('\n') for l in open(p, encoding='utf-8') if l.split('#')[0].strip()]

    def addr(self, o):
        """表示・読み・座標チェックに使う住所（extra.json の addr で直したものを優先）"""
        return self.extra.get('addr', {}).get(str(o['id'])) or self.strip_pref(o['a'])

    def strip_pref(self, a):
        """住所の先頭の県名（公式住所は「埼玉県埼玉県…」と重なることがある）を1つにする"""
        return re.sub('^(' + self.name + ')+', self.name, a).replace('\u3000', ' ')


def pref():
    if len(sys.argv) < 2:
        sys.exit('usage: python3 %s <県コード>' % sys.argv[0])
    return Pref(sys.argv[1])


def latest_rows(P):
    """latest.csv（geolonia）のこの県の行。区割り変更は extra.json の ward_remap {旧区:[新区…]} と ward_kana {新区:カナ} で読み替える
    （例 浜松市 2024-01-01：中/東/西/南区→中央区、北区→中央区＋浜名区、浜北区→浜名区。北区の町は両方の新区の行として出す）"""
    import csv
    rm = P.extra.get('ward_remap', {}); wk = P.extra.get('ward_kana', {})
    for r in csv.reader(open(os.path.join(SHARED, 'latest.csv'), encoding='utf-8')):
        if r[0] != P.p2:
            continue
        if r[5] in rm:
            for nw in rm[r[5]]:
                x = list(r); x[5] = nw; x[6] = wk.get(nw, x[6]); yield x
        else:
            yield r


def n03_name(p):
    """国土数値情報 N03 の属性 → 市区町村名。支庁・振興局は付けない。N03 2023 年版以降は政令市の区が N03_005 にある"""
    if not p.get('N03_004') or p['N03_004'] == '所属未定地':
        return None
    n = p.get('N03_003') or ''
    if n.endswith('支庁') or n.endswith('振興局'):
        n = ''
    return n + p['N03_004'] + (p.get('N03_005') or '')


def n03_path(P):
    ov = P.f('N03_override.geojson')
    return ov if os.path.exists(ov) else os.path.join(SHARED, f'N03_{P.p2}.json')


def hira(s):
    return ''.join(chr(ord(c) - 96) if 'ァ' <= c <= 'ヶ' else c for c in s)


def gun_split(m):
    """「〇〇郡〇〇町」→ (郡, 町村)。小郡市・蒲郡市・郡山市は郡ではない（郡のあとに町/村が要る）"""
    g = re.match(r'^(.+?郡)(.+[町村])$', m)
    return (g.group(1), g.group(2)) if g else None


def strip_gun(m):
    g = gun_split(m)
    return g[1] if g else m


# ---------- index.html の定数（JSON / JS リテラル） ----------
def _skip_str(s, i):
    q = s[i]; i += 1
    while s[i] != q:
        i += 2 if s[i] == '\\' else 1
    return i + 1


def lit_span(h, head):
    """head（例 'const NEAR=' / 'MUNI[23]='）直後のリテラル（{…} [...] new Set([...])）の範囲"""
    i = h.find(head)
    if i < 0:
        return None
    i += len(head)
    if h.startswith('new Set(', i):
        i += len('new Set(')
    j = i; depth = 0
    while True:
        c = h[j]
        if c in '"\'`':
            j = _skip_str(h, j); continue
        if c in '[{(':
            depth += 1
        elif c in ']})':
            depth -= 1
            if depth == 0:
                return i, j + 1
        j += 1


def js2json(t):
    """素のキー・単引用符の JS リテラルを JSON に"""
    out = []; i = 0
    while i < len(t):
        c = t[i]
        if c in '"\'':
            j = _skip_str(t, i); body = t[i + 1:j - 1]
            if c == "'":
                body = body.replace("\\'", "'").replace('"', '\\"')
            out.append('"' + body + '"'); i = j; continue
        m = re.match(r'([A-Za-z_$][\w$]*|\d+)\s*:', t[i:])
        if m and (not out or out[-1].rstrip()[-1:] in '{,'):
            out.append('"' + m.group(1) + '":'); i += m.end(); continue
        out.append(c); i += 1
    return json.loads(''.join(out))


def jsdump(v):
    """JS 風（素のキー・単引用符）で書く。ISLANDS / FIT_BOX / ISL_MAIN 用"""
    if isinstance(v, dict):
        return '{' + ','.join((k if re.match(r'^([A-Za-z_]\w*|\d+)$', str(k)) else json.dumps(k, ensure_ascii=False)) + ':' + jsdump(x) for k, x in v.items()) + '}'
    if isinstance(v, list):
        return '[' + ','.join(jsdump(x) for x in v) + ']'
    if isinstance(v, str):
        return "'" + v.replace("\\", "\\\\").replace("'", "\\'") + "'"
    return json.dumps(v, ensure_ascii=False)


def cdump(v):
    return json.dumps(v, ensure_ascii=False, separators=(',', ':'))


class Index:
    """index.html を読み、定数を取り出し・差し替える"""
    def __init__(self, path=None):
        self.path = path or os.path.join(REPO, 'index.html')
        self.h = open(self.path, encoding='utf-8').read()

    def has(self, head):
        return self.h.find(head) >= 0

    def get(self, head):
        a, b = lit_span(self.h, head)
        t = self.h[a:b]
        try:
            return json.loads(t)
        except ValueError:
            return js2json(t)

    def put(self, head, text):
        a, b = lit_span(self.h, head)
        self.h = self.h[:a] + text + self.h[b:]

    # 便利関数
    def obj(self, name):
        return self.get('const ' + name + '=')

    def put_obj(self, name, d, js=False):
        self.put('const ' + name + '=', jsdump(d) if js else cdump(d))

    def set(self, name):
        return self.get('const ' + name + '=new Set(')

    def put_set(self, name, items):
        self.put('const ' + name + '=new Set(', '[' + ','.join(jsdump(x) if isinstance(x, str) else str(x) for x in items) + ']')

    def save(self):
        open(self.path, 'w', encoding='utf-8').write(self.h)
