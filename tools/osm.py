import json,urllib.request,urllib.parse,time
# 東京都（本土＋伊豆諸島＋小笠原）
q='[out:json][timeout:180];(node["place"~"city|town|village|suburb|quarter"](35.45,138.9,35.92,139.95);node["place"~"city|town|village|suburb|quarter|island"](24.0,139.0,34.9,142.5););out body;'
eps=['https://overpass.kumi.systems/api/interpreter','https://lz4.overpass-api.de/api/interpreter','https://z.overpass-api.de/api/interpreter','https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter']
for ep in eps*2:
    try:
        d=json.load(urllib.request.urlopen(urllib.request.Request(ep,data=urllib.parse.urlencode({'data':q}).encode(),headers={'User-Agent':'fukeiin-map label alignment'}),timeout=200))
        json.dump([{'name':e['tags'].get('name'),'place':e['tags'].get('place'),'lat':e['lat'],'lon':e['lon']} for e in d['elements']],open('tools/osm_places_13.json','w'),ensure_ascii=False,indent=0);print('ok',ep,len(d['elements']));break
    except Exception as e: print(ep,e);time.sleep(15)
