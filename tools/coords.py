# 滋賀県の郵便局の座標を日本郵便の郵便局検索から取る（pref25.json を更新）
import json, re, sys, time, html, urllib.request, urllib.parse
PREF=int(sys.argv[1])
UA={'User-Agent':'Mozilla/5.0 (fukeiin-map data)'}
def get(u,enc='euc-jp'):
    for t in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40).read().decode(enc,'replace')
        except Exception as e: print('retry',u,e);time.sleep(3+t*3)
    return ''
offs=json.load(open(f'tools/pref{PREF}.json'))
MAP='https://map.japanpost.jp/p/search/'
top=get(f'{MAP}search.htm?type=ShopA&area1={PREF}')
groups=set(re.findall(r'(search\.htm\?[^"]*kanagroup=\w+)',top))
areas=set(re.findall(r'(search\.htm\?[^"]*area2=[^"&]+[^"]*selnm=[^"]+)',top))
for g in groups: areas|=set(re.findall(r'(search\.htm\?[^"]*area2=[^"&]+[^"]*selnm=[^"]+)',get(MAP+html.unescape(g))))
shops={}
for a in sorted(areas):
    seen=set();queue=[MAP+html.unescape(a)]
    while queue:
        u=queue.pop(0)
        if u in seen: continue
        seen.add(u);h=get(u);time.sleep(.25)
        for href,txt in re.findall(r'href="([^"]*dtl/[^"]*)"[^>]*>(.*?)</a>',h,re.S):
            t=html.unescape(re.sub(r'<[^>]+>','',txt)).replace('\xa0','').strip().split('\n')[0].strip()
            if t: shops.setdefault(t,urllib.parse.urljoin(u,html.unescape(href)))
        for p in re.findall(r'href="(search\.htm\?[^"]*page=\d+[^"]*)"',h):
            pu=MAP+html.unescape(p)
            if 'area2=' in pu and pu not in seen and len(seen)<30: queue.append(pu)
def norm(s): return s.replace('郵便局','').replace(' ','').replace('　','').strip()
byname={}
for t,u in shops.items(): byname.setdefault(norm(t),[]).append(u)
print('shops',len(shops),list(byname.items())[:5])
dbg=0;ok=0
for o in offs:
    cands=byname.get(o['n'],[])
    if dbg<3: print('MATCH',o['n'],cands)
    for u in cands[:3]:
        h=get(u);time.sleep(.3)
        if dbg<2:
            for kw in ['Zdc','lat','緯度','Init(']:
                k=h.find(kw)
                if k>=0: print('DTL',kw,h[max(0,k-200):k+300].replace('\n',' '));break
            dbg+=1
        m=re.search(r'ZdcEmapInit\(\s*["\']?([\d.]+)["\']?\s*,\s*["\']?([\d.]+)',h) or re.search(r'lat\s*[=:]\s*["\']?(3\d\.\d+).*?lon\w*\s*[=:]\s*["\']?(13\d\.\d+)',h,re.S)
        if m:
            a,b=float(m.group(1)),float(m.group(2));la,lo=(a,b) if a<b else (b,a)
            if la>1000: la,lo=la/3600000,lo/3600000
            o['la'],o['lo'],o['src']=round(la,5),round(lo,5),'jp';ok+=1;break
print('jp coords',ok,'of',len(offs))
json.dump(offs,open(f'tools/pref{PREF}.json','w'),ensure_ascii=False,indent=0)
