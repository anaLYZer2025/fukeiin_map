# 日本郵便の公開ページから1県ぶんの風景印を集める（画像は保存しない）
#   python3 fetch.py <県コード>      → ~/work/<slug>/raw.json（使用中） / abolished.json（廃止）
# www.post.japanpost.jp はコンテナから届く（2026-12-20 時点）。届かなければ actions.yml で実行。
# 画像名は「N_日時.jpg」の N_ まで含めて保存する（9_ 決め打ちだと東京・千葉などで画像が出ない：fukeiin_map 3a2db9f）。
# shape = 外形の判定材料（asp 縦横比 / rsd 半径のばらつき / prof 角度ごとの半径）。変形印の候補探しに使う。
import json, re, time, io, math, html, urllib.request
from fk import *
P = pref()
UA = {'User-Agent': 'Mozilla/5.0 (fukeiin-map data)'}
BASE = 'https://www.post.japanpost.jp/enjoy/culture/stamp/fuke/'
IMGB = 'https://www.post.japanpost.jp/kitte_hagaki/stamp/preview/img/fuke/'
def get(u, raw=False):
    for t in range(5):
        try:
            b = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40).read()
            return b if raw else b.decode('utf-8', 'replace')
        except Exception as e:
            print('retry', u, e); time.sleep(3 + t * 4)
    raise RuntimeError(u)
items = []
for page in range(1, 80):
    h = get(f'{BASE}item.php?pref_id={P.code}&page={page}')
    blocks = re.findall(r'<div class="post">(.*?)</div><!-- /.post -->', h, re.S)
    if not blocks:
        break
    for b in blocks:
        m = re.search(r'detail\.php\?id=(\d+)', b)
        if m:
            ab = re.search(r'<dd class="abolition">([^<]*)', b)
            items.append({'id': int(m.group(1)), 'abolished': ab.group(1).strip() if ab else ''})
    time.sleep(.5)
print('list', len(items), 'abolished', sum(1 for i in items if i['abolished']))
def dd(h, label):
    m = re.search(r'<dt>' + label + r'</dt>\s*<dd>(.*?)</dd>', h, re.S)
    return html.unescape(re.sub(r'<[^>]+>', '', re.sub(r'<br\s*/?>', '\n', m.group(1)))).strip() if m else ''
def shape(im_name):
    stem, ext = im_name.rsplit('.', 1)
    im = Image.open(io.BytesIO(get(f'{IMGB}{stem}.{ext}', raw=True))).convert('L')
    im.thumbnail((300, 300)); w, h = im.size; px = im.load()
    ink = [(x, y) for y in range(h) for x in range(w) if px[x, y] < 110]
    xs = sorted(p[0] for p in ink); ys = sorted(p[1] for p in ink); n = len(xs)
    x0, x1 = xs[int(n * .003)], xs[int(n * .997)]; y0, y1 = ys[int(n * .003)], ys[int(n * .997)]
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; rx, ry = max(1, (x1 - x0) / 2), max(1, (y1 - y0) / 2)
    bins = [0] * 180
    for x, y in ink:
        dx, dy = (x - cx) / rx, (y - cy) / ry; r = math.hypot(dx, dy)
        if r <= 1.5:
            a = int((math.atan2(dy, dx) + math.pi) / (2 * math.pi) * 180) % 180; bins[a] = max(bins[a], r)
    rs = [r for r in bins if r > 0]; mean = sum(rs) / len(rs); sd = (sum((r - mean) ** 2 for r in rs) / len(rs)) ** .5
    return {'asp': round((x1 - x0) / (y1 - y0), 3), 'rsd': round(sd / mean, 4), 'prof': [round(r, 3) for r in bins]}
try:
    from PIL import Image
except ImportError:
    Image = None; print('Pillow なし：shape は取らない')
act, abo = [], []
for it in items:
    h = get(f'{BASE}detail.php?id={it["id"]}')
    addr = dd(h, '開設場所'); zp = re.search(r'〒(\d{3}-\d{4})', addr)
    im = re.search(r'img/fuke/(?:\./)?(\d+_[^"\']+?)_thum\.(\w+)', h)
    au = dd(h, '図案作成者名')
    o = {'id': it['id'], 'n': dd(h, '郵便局名').replace('郵便局', ''), 'a': addr.split('\n')[-1].strip(),
         'zip': zp.group(1) if zp else '', 's': dd(h, '使用開始日'), 'au': '' if au in ('-', '－') else au,
         'd': dd(h, '意匠図案説明').replace('\n', ' '), 'im': (im.group(1) + '.' + im.group(2)) if im else '', 'bk': dd(h, '備考')}
    if not o['im']:
        print('NOIMG', o['id'], o['n'])
    if it['abolished']:
        o['ab'] = it['abolished']; abo.append(o)
    else:
        if Image and o['im']:
            try: o['shape'] = shape(o['im'])
            except Exception as e: print('shape', o['id'], e)
        act.append(o)
    time.sleep(.4)
P.save('raw.json', act); P.save('abolished.json', abo)
print('active', len(act), 'abolished', len(abo), '→', P.D)
