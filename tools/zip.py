# 郵便番号の表（index.html の ZIP）を作る：各局の公式ページの「開設場所」から取る
#   python3 tools/zip.py            まだ番号のない局だけ取りに行き、index.html の ZIP を書き直す（局を足した後はこれだけ）
#   python3 tools/zip.py cache.json 途中の結果 {局ID: [番号, 住所, 局名]} を使う（全局は約35分）
import html, json, re, sys, os, time, urllib.request, concurrent.futures as cf
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'index.html')
s = open(P, encoding='utf8').read()
D = json.JSONDecoder()
offs = [o['id'] for m in re.finditer(r'^const OFFICES(?:_\d+)?=', s, re.M) for o in D.raw_decode(s, m.end())[0]]
at = s.index('const ZIP=') + 10
Z, end = D.raw_decode(s, at)
of = {int(a): int(b) for a, b in re.findall(r'"?(\d+)"?:(\d+)', re.search(r'OFID=\{([^}]*)\}', s).group(1))}
if len(sys.argv) > 1:
    Z.update({k: v[0].replace('-', '') for k, v in json.load(open(sys.argv[1], encoding='utf8')).items() if v[0]})
# 公式ページに番号がない・住所と合わない局（2026-12-28 に日本郵便の郵便番号データで確かめた）。坪田のページは台東区の住所、十和田元町・菅平は移転前の番号
FIX = {'4507': '3480006', '4593': '3670254', '4196': '3000061', '121': '1001211', '423': '0340003', '96': '3862204', '7539': '9593449',
       '7457': '3960009', '7298': '3820925', '268': '6200017', '11917': '6120012', '8611': '7920841', '1419': '9820045', '7408': '3990036', '7445': '3960041', '1147': '7902648'}
def get(i):
    u = f'https://www.post.japanpost.jp/enjoy/culture/stamp/fuke/detail.php?id={of.get(i, i)}'
    for t in range(4):
        try:
            h = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=30).read().decode('utf8', 'replace')
            m = re.search(r'<dt>開設場所</dt>\s*<dd>(.*?)</dd>', h, re.S)
            z = re.search(r'〒\s*(\d{3})-(\d{4})', html.unescape(m.group(1)) if m else '')
            return i, z.group(1) + z.group(2) if z else ''
        except OSError:
            time.sleep(2 * (t + 1))
    return i, ''
todo = [i for i in offs if str(i) not in Z]
with cf.ThreadPoolExecutor(4) as x:
    got = dict(x.map(get, todo))
Z.update({str(i): z for i, z in got.items() if z})
Z.update(FIX)
Z = {str(i): Z[str(i)] for i in sorted(offs) if str(i) in Z}
open(P, 'w', encoding='utf8').write(s[:at] + json.dumps(Z, separators=(',', ':')) + s[end:])
print(f'{len(Z)} / {len(offs)} 局', '番号なし:', [i for i in offs if str(i) not in Z])
