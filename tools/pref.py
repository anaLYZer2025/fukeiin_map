# 指定した都道府県の風景印のある郵便局を日本郵便の公開ページから集め、座標・図案説明・外形判定を JSON に保存する（画像は保存しない）
import json, re, sys, time, io, math, html, urllib.request, urllib.parse
from PIL import Image
PREF=int(sys.argv[1])
UA={'User-Agent':'Mozilla/5.0 (fukeiin-map data)'}
def get(u,enc='utf-8',raw=False):
    for t in range(4):
        try:
            b=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40).read()
            return b if raw else b.decode(enc,'replace')
        except Exception as e:
            print('retry',u,e);time.sleep(3+t*3)
    raise RuntimeError(u)
BASE='https://www.post.japanpost.jp/enjoy/culture/stamp/fuke/'
# 1) 一覧
items=[]
for page in range(1,40):
    h=get(f'{BASE}item.php?pref_id={PREF}&page={page}')
    blocks=re.findall(r'<div class="post">(.*?)</div><!-- /.post -->',h,re.S)
    if not blocks: break
    for b in blocks:
        m=re.search(r'detail\.php\?id=(\d+)',b)
        if not m: continue
        ab=re.search(r'<dd class="abolition">([^<]*)',b)
        items.append({'id':int(m.group(1)),'abolished':ab.group(1).strip() if ab else ''})
    time.sleep(.5)
print('list',len(items),'abolished',sum(1 for i in items if i['abolished']))
items=[i for i in items if not i['abolished']]
# 2) 詳細
def dd(h,label):
    m=re.search(r'<dt>'+label+r'</dt>\s*<dd>(.*?)</dd>',h,re.S)
    return html.unescape(re.sub(r'<br\s*/?>','\n',m.group(1))).strip() if m else ''
offs=[]
for it in items:
    h=get(f'{BASE}detail.php?id={it["id"]}')
    name=dd(h,'郵便局名').replace('郵便局','')
    addr=dd(h,'開設場所');zp=re.search(r'〒(\d{3}-\d{4})',addr)
    addr=addr.split('\n')[-1].strip()
    im=re.search(r'img/fuke/\./9_([^"]+?)_thum\.(\w+)"',h)
    au=dd(h,'図案作成者名');au='' if au in('-','－') else au
    bk=dd(h,'備考')
    if not offs: print('DT labels',re.findall(r'<dt>(.*?)</dt>',h))
    offs.append({'bk':bk,'id':it['id'],'n':name,'a':addr,'zip':zp.group(1) if zp else '','s':dd(h,'使用開始日'),'au':au,'d':dd(h,'意匠図案説明').replace('\n',' '),'im':(im.group(1)+'.'+im.group(2)) if im else ''})
    time.sleep(.4)
print('details',len(offs))
# 3) 座標（日本郵便の郵便局検索）
MAP='https://map.japanpost.jp/p/search/'
top=get(f'{MAP}search.htm?type=ShopA&area1={PREF}','euc-jp')
groups=set(re.findall(r'(search\.htm\?[^"]*kanagroup=\w+)',top))
areas=set(re.findall(r'(search\.htm\?[^"]*area2=[^"&]+[^"]*selnm=[^"]+)',top))
for g in groups:
    areas|=set(re.findall(r'(search\.htm\?[^"]*area2=[^"&]+[^"]*selnm=[^"]+)',get(MAP+html.unescape(g),'euc-jp')));time.sleep(.3)
print('areas',len(areas))
shops={}
dbg=0
for a in sorted(areas):
    seen=set();queue=[MAP+html.unescape(a)]
    while queue:
        u=queue.pop(0)
        if u in seen: continue
        seen.add(u);h=get(u,'euc-jp');time.sleep(.3)
        if dbg<1:
            k=h.find('dtl');print('SAMPLE',h[max(0,k-800):k+800]);dbg+=1
        for href,txt in re.findall(r'href="([^"]*dtl/[^"]*)"[^>]*>(.*?)</a>',h,re.S):
            t=re.sub(r'<[^>]+>','',txt).strip()
            if t: shops.setdefault(t,urllib.parse.urljoin(u,html.unescape(href)))
        for p in re.findall(r'href="(search\.htm\?[^"]*page=\d+[^"]*)"',h):
            pu=MAP+html.unescape(p)
            if 'area2=' in pu and pu not in seen and len(seen)<30: queue.append(pu)
print('shops',len(shops),list(shops.items())[:3])
def norm(s): return html.unescape(s).replace('\xa0','').replace('郵便局','').replace(' ','').replace('　','').strip()
byname={}
for t,u in shops.items(): byname.setdefault(norm(t),[]).append(u)
miss=[]
for o in offs:
    cands=byname.get(o['n'],[])
    ll=None
    for u in cands[:3]:
        h=get(u,'euc-jp');time.sleep(.3)
        m=re.search(r'ZdcEmapInit\(\s*([\d.]+)\s*,\s*([\d.]+)',h)
        if m:
            la,lo=float(m.group(1)),float(m.group(2))
            if la<lo: ll=(la,lo)
            else: ll=(lo,la)
            if o['zip'] and o['zip'].replace('-','') not in h.replace('-',''): continue
            break
    if ll: o['la'],o['lo'],o['src']=round(ll[0],5),round(ll[1],5),'jp'
    else: miss.append(o)
print('coords from japanpost',len(offs)-len(miss),'missing',len(miss))
# 地理院の住所検索で補完
for o in miss:
    try:
        r=json.loads(get('https://msearch.gsi.go.jp/address-search/AddressSearch?q='+urllib.parse.quote(o['a'])))
        if r:
            lo,la=r[0]['geometry']['coordinates'];o['la'],o['lo'],o['src']=round(la,5),round(lo,5),'gsi'
    except Exception as e: print('gsi',o['n'],e)
    time.sleep(.4)
# 4) 外形
for o in offs:
    if not o['im']: continue
    stem,ext=o['im'].rsplit('.',1)
    try:
        im=Image.open(io.BytesIO(get(f'https://www.post.japanpost.jp/kitte_hagaki/stamp/preview/img/fuke/9_{stem}.{ext}',raw=True))).convert('L')
        im.thumbnail((300,300));w,h=im.size;px=im.load()
        ink=[(x,y) for y in range(h) for x in range(w) if px[x,y]<110]
        xs=sorted(p[0] for p in ink);ys=sorted(p[1] for p in ink);n=len(xs)
        x0,x1=xs[int(n*.003)],xs[int(n*.997)];y0,y1=ys[int(n*.003)],ys[int(n*.997)]
        cx,cy=(x0+x1)/2,(y0+y1)/2;rx,ry=max(1,(x1-x0)/2),max(1,(y1-y0)/2)
        bins=[0]*180
        for x,y in ink:
            dx,dy=(x-cx)/rx,(y-cy)/ry;r=math.hypot(dx,dy)
            if r>1.5: continue
            a=int((math.atan2(dy,dx)+math.pi)/(2*math.pi)*180)%180;bins[a]=max(bins[a],r)
        rs=[r for r in bins if r>0];mean=sum(rs)/len(rs);sd=(sum((r-mean)**2 for r in rs)/len(rs))**.5
        o['shape']={'asp':round((x1-x0)/(y1-y0),3),'rsd':round(sd/mean,4),'prof':[round(r,3) for r in bins]}
    except Exception as e: print('img',o['n'],e)
    time.sleep(.3)
json.dump(offs,open(f'tools/pref{PREF}.json','w'),ensure_ascii=False,indent=0)
print('done')
