import json,re,io,math,time,urllib.request
from PIL import Image
UA={'User-Agent':'Mozilla/5.0 (fukeiin-map data)'}
def get(u,raw=False):
    for t in range(4):
        try:
            b=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40).read();return b if raw else b.decode('utf-8','replace')
        except Exception as e: print('retry',u,e);time.sleep(3+t*3)
    return b'' if raw else ''
BASE='https://www.post.japanpost.jp/enjoy/culture/stamp/fuke/'
offs=json.load(open('tools/pref13.json'))
dbg=0
for o in offs:
    h=get(f'{BASE}detail.php?id={o["id"]}')
    if dbg<2: print('IMGS',re.findall(r'<img[^>]+>',h)[:12]);dbg+=1
    m=re.search(r'img/fuke/(?:\./)?9_([^"\']+?)_thum\.(\w+)',h) or re.search(r'img/fuke/(?:\./)?9_([^"\']+?)\.(\w+)',h)
    o['im']=(m.group(1)+'.'+m.group(2)) if m else ''
    time.sleep(.3)
    if not o['im']: print('noimg',o['id']);continue
    stem,ext=o['im'].rsplit('.',1)
    try:
        im=Image.open(io.BytesIO(get(f'https://www.post.japanpost.jp/kitte_hagaki/stamp/preview/img/fuke/9_{stem}.{ext}',raw=True))).convert('L')
        im.thumbnail((300,300));w,hh=im.size;px=im.load()
        ink=[(x,y) for y in range(hh) for x in range(w) if px[x,y]<110]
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
json.dump(offs,open('tools/pref13.json','w'),ensure_ascii=False,indent=0)
print('im',sum(1 for o in offs if o['im']),'shape',sum(1 for o in offs if 'shape' in o))
