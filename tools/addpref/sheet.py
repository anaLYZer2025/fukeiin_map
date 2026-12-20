# 確認用の一覧画像（20印/枚、id つき）→ ~/work/<slug>/sheets/。画像キーワード（imgnotes.txt）と変形印の判定に使う。
#   python3 sheet.py <県コード>   （画像はリポジトリに入れない。fukeiin_review の一時ブランチか手元でだけ見る）
import io, time, os, urllib.request
from PIL import Image, ImageDraw, ImageFont
from fk import *
P = pref(); L = P.load('raw.json'); out = P.f('sheets'); os.makedirs(out, exist_ok=True)
try: F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22)
except OSError: F = ImageFont.load_default()
S, C, R = 300, 5, 4
for k in range(0, len(L), C * R):
    ch = L[k:k + C * R]; rows = (len(ch) + C - 1) // C
    sh = Image.new('RGB', (C * S, rows * (S + 30)), 'white'); d = ImageDraw.Draw(sh)
    for j, o in enumerate(ch):
        x, y = (j % C) * S, (j // C) * (S + 30); d.text((x + 6, y + 2), str(o['id']), fill='red', font=F)
        if not o.get('im'): continue
        for t in range(4):
            try:
                b = urllib.request.urlopen(urllib.request.Request('https://www.post.japanpost.jp/kitte_hagaki/stamp/preview/img/fuke/' + o['im'], headers={'User-Agent': 'Mozilla/5.0'}), timeout=40).read()
                p = Image.open(io.BytesIO(b)).convert('RGB'); p.thumbnail((S - 8, S - 8)); sh.paste(p, (x + 4, y + 30)); break
            except Exception as e: print('retry', o['id'], e); time.sleep(3)
        time.sleep(.25)
    sh.save(f'{out}/s{k // (C * R):03d}.jpg', quality=78)
print('sheets →', out)
