import json,urllib.request,urllib.parse
q='''[out:json][timeout:300];
area["ISO3166-1"="JP"][admin_level=2]->.jp;
nwr(area.jp)["wikidata"][!"wikipedia"]["name"][~"^(tourism|historic|leisure|amenity|man_made|natural)$"~"^(museum|gallery|zoo|aquarium|theme_park|attraction|castle|park|garden|stadium|theatre|arts_centre|planetarium|place_of_worship|lighthouse|tower|peak|volcano|viewpoint|monument|memorial|ruins|archaeological_site)$"];
out center tags;'''
r=urllib.request.urlopen(urllib.request.Request('https://overpass-api.de/api/interpreter',data=urllib.parse.urlencode({'data':q}).encode(),headers={'User-Agent':'fukeiin-map-places/0.1'}),timeout=600)
d=json.load(r);json.dump(d,open('/tmp/pv/osm_raw2.json','w'),ensure_ascii=False);print(len(d['elements']))
