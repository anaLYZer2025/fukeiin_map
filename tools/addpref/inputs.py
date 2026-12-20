# 共通入力を ~/work/_shared/ に用意する（あるものは取り直さない）
#   python3 inputs.py <県コード>
#   latest.csv      geolonia/japanese-addresses（町丁目の読み・代表点）
#   stations.json   piuccio/open-data-jp-railway-stations（最寄駅）
#   N03_NN.json     smartnews-smri/japan-topography s0010（粗い市町村境界：MUNI[N]・座標チェック用）
#   jcg/geojson/NN  niiyz/JapanCityGeoJson（細かい市町村境界：data/muni/NN.json 用、海岸線どおり）
#   osm_places_NN.json  Overpass の place ノード（市町村名ラベルの位置）
# 注意: どれも古い区割りのことがある（例 浜松市は 2024-01-01 に 7区→3区。latest.csv / N03 は旧区のまま）。
#       区割りが変わった市は README「区割りの変更」を見ること。
import os, subprocess, urllib.request, urllib.parse, json, time, sys
from fk import *
P = pref(); S = SHARED + '/'
def dl(url, path):
    if os.path.exists(path) and os.path.getsize(path) > 0:
        print('have', path); return
    print('get', url)
    urllib.request.urlretrieve(url, path + '.tmp'); os.replace(path + '.tmp', path)
dl('https://raw.githubusercontent.com/geolonia/japanese-addresses/master/data/latest.csv', S + 'latest.csv')
dl('https://raw.githubusercontent.com/piuccio/open-data-jp-railway-stations/master/stations.json', S + 'stations.json')
dl(f'https://raw.githubusercontent.com/smartnews-smri/japan-topography/main/data/municipality/geojson/s0010/N03-21_{P.p2}_210101.json', S + f'N03_{P.p2}.json')
J = S + 'jcg'
if not os.path.exists(J):
    subprocess.run(['git', 'clone', '-q', '--depth', '1', '--filter=blob:none', '--sparse', 'https://github.com/niiyz/JapanCityGeoJson.git', J], check=True)
dirs = subprocess.run(['git', '-C', J, 'sparse-checkout', 'list'], capture_output=True, text=True).stdout.split()
if f'geojson/{P.p2}' not in dirs:
    subprocess.run(['git', '-C', J, 'sparse-checkout', 'add', f'geojson/{P.p2}'], check=True)
print('jcg', len(os.listdir(f'{J}/geojson/{P.p2}')), 'files')
op = S + f'osm_places_{P.p2}.json'
if not os.path.exists(op):
    s, w, n, e = P.bbox
    q = f'[out:json][timeout:120];(node["place"~"city|town|village|suburb|quarter"]({s},{w},{n},{e}););out body;'
    for t in range(4):
        try:
            r = urllib.request.urlopen(urllib.request.Request('https://overpass-api.de/api/interpreter', data=urllib.parse.urlencode({'data': q}).encode(),
                headers={'User-Agent': 'fukeiin-map label positions (github.com/anaLYZer2025/fukeiin_map)'}), timeout=180).read()
            d = json.loads(r); json.dump(d, open(op, 'w'), ensure_ascii=False); print('osm places', len(d['elements'])); break
        except Exception as ex:
            print('overpass retry', ex); time.sleep(20)
    else:
        print('OSM 取得失敗：Actions（actions.yml の osm ステップ）で取る')
