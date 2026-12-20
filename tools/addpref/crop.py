# 余白の多い風景印だけ切り抜き位置を測る → crop.json {id:[画像幅%, 左%, 上%]}（index.html の IMG_CROP）
#   python3 crop.py <県コード>
# 画像は日本郵便から直接表示し、複製は置かない（Alice 12-15）。ここでは位置だけ測る。
# 測り方：サムネイル（幅280px）で min(R,G,B)<200 を墨とし、墨の外接正方形＋4%を枠に合わせる。
#         拡大率 gain = 画像の長辺 / 枠 が 1.08 を超える印だけ載せる（既存 IMG_CROP と照合：鳥取・愛知 219局中 213 一致、残りは ±0.5% の丸め差）。
import io, re, time, urllib.request
from PIL import Image
from fk import *
import os
P = pref(); out = {}
IMGB = 'https://www.post.japanpost.jp/kitte_hagaki/stamp/preview/img/fuke/'
def measure(im_name):
    if '.' not in im_name: return None
    stem, ext = (im_name if re.match(r'\d+_', im_name) else '9_' + im_name).rsplit('.', 1)
    for t in range(4):
        try:
            b = urllib.request.urlopen(urllib.request.Request(f'{IMGB}{stem}_thum.{ext}', headers={'User-Agent': 'Mozilla/5.0'}), timeout=30).read(); break
        except Exception as e: print('retry', im_name, e); time.sleep(3)
    else: return None
    im = Image.open(io.BytesIO(b)).convert('RGB'); W, H = im.size; px = im.load()
    xs = []; ys = []
    for y in range(H):
        for x in range(W):
            if min(px[x, y]) < 200: xs.append(x); ys.append(y)
    if not xs: return None
    x0, x1, y0, y1 = min(xs), max(xs) + 1, min(ys), max(ys) + 1
    B = max(x1 - x0, y1 - y0) * 1.04
    if max(W, H) / B <= 1.08: return None
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    return [round(W / B * 100, 1), round(-(cx - B / 2) / B * 100, 1), round(-(cy - B / 2) / B * 100, 1)]
src = P.load('pref.json') if os.path.exists(P.f('pref.json')) else P.load('raw.json')
for o in src:
    if o.get('im'):
        c = measure(o['im'])
        if c: out[str(o['id'])] = c
    time.sleep(.2)
P.save('crop.json', out); print('crop', len(out), 'of', len(src))
