import json,urllib.request,urllib.parse,sys
q='''[out:json][timeout:300];
area["ISO3166-1"="JP"][admin_level=2]->.jp;
nwr(area.jp)["wikipedia"~"^ja:"]["name"][~"^(tourism|amenity|leisure|historic|building|natural|man_made|aeroway)$"~"."];
out center tags;'''
r=urllib.request.urlopen(urllib.request.Request('https://overpass-api.de/api/interpreter',data=urllib.parse.urlencode({'data':q}).encode(),headers={'User-Agent':'fukeiin-map-places/0.1'}),timeout=900)
d=json.load(r);json.dump(d,open('/tmp/pv/osm_raw.json','w'),ensure_ascii=False);print(len(d['elements']))
