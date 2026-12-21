import json,glob,math,sys
pv={}
for f in [f for f in glob.glob('./tmp_pv_copy/out*/pv*.json') if '/out3/' not in f]: pv.update(json.load(open(f)))
def sc(t):
    v=pv.get(t)
    if not v or v.get('dis'):return 0
    return min(99,round(math.log10(v['v']+1)*20))
P=json.load(open('./places_base.json'))
c=json.load(open('./cand.json'))
import os
if os.path.exists('./cand2.json'):c+=[dict(o,c2=1) for o in json.load(open('./cand2.json'))]
def dk(a,b,c_,d):
    return math.hypot((a-c_)*111,(b-d)*91)
L=[]
for n,ct,la,lo,*_ in P['l']:
    L.append([n,ct,la,lo,sc(n),0])
old={}
for x in L: old.setdefault(x[0],[]).append(x)
add=0;skip=0
MINV=int(sys.argv[1]) if len(sys.argv)>1 else 30
for o in c:
    n=o['n'].strip()
    import re
    if re.search('[A-Za-z]',n):
        t=re.sub(r'\s*\(.*?\)$','',o['w']);n=t if not re.search('[A-Za-z]',t) else re.sub(r'\s*[A-Za-z][A-Za-z .\'-]*','',n).strip() or n
    if n.endswith('駅') or not o['pr']:continue
    v=pv.get(o['w']);vv=(v or {}).get('v',0) if v and not v.get('dis') else 0
    s=sc(o['w'])
    if o.get('z'):s=0  # 同じ記事の別の点・所在地が合わない点：記事の人気を持たない（ZZ102 gg2）。実在の地点なので閲覧数の下限なしで残す
    m=[x for x in old.get(n,[]) if dk(x[2],x[3],o['la'],o['lo'])<6]
    if m:
        for x in m: x[4]=max(x[4],s)
        continue
    if not o.get('z') and (vv<MINV or (o.get('c2') and not v)): skip+=1;continue
    x=[n,o['pr']+o['ct'],o['la'],o['lo'],s,1];L.append(x);old.setdefault(n,[]).append(x);add+=1
S=[[n,pk,la,lo,sc(n+'駅')] for n,pk,la,lo,*_ in P['s']]
out={'l':[[x[0],x[1],round(x[2],4),round(x[3],4),x[4]]+([1] if x[5] else []) for x in L],'s':S}
js=json.dumps(out,ensure_ascii=False,separators=(',',':'))
open('./places_new.json','w').write(js)
print('landmarks',len(L),'added',add,'skipped(low views)',skip,'bytes',len(js.encode()))
import gzip;print('gzip',len(gzip.compress(js.encode())))
