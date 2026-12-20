import json,urllib.request,urllib.parse,time,sys
UA={'User-Agent':'fukeiin-map place popularity (github.com/anaLYZer2025/fukeiin_map)'}
def api(titles):
    q={'action':'query','format':'json','formatversion':'2','redirects':'1','prop':'pageviews|pageprops','ppprop':'disambiguation','pvipdays':'60','titles':'|'.join(titles),'maxlag':'5'}
    for t in range(5):
        try:
            r=urllib.request.urlopen(urllib.request.Request('https://ja.wikipedia.org/w/api.php?'+urllib.parse.urlencode(q),headers=UA),timeout=60)
            return json.load(r)
        except Exception as e:
            print('retry',e,file=sys.stderr);time.sleep(5*(t+1))
    return {}
def views(titles):
    out={}
    titles=list(dict.fromkeys(titles))
    for i in range(0,len(titles),50):
        b=titles[i:i+50];j=api(b).get('query',{})
        m={}
        for k in ('normalized','redirects'):
            for x in j.get(k,[]): m[x['from']]=x['to']
        pg={p['title']:p for p in j.get('pages',[])}
        for t in b:
            u=t
            for _ in range(3):
                if u in m:u=m[u]
            p=pg.get(u)
            if not p or p.get('missing'): out[t]=None;continue
            dis='pageprops' in p and 'disambiguation' in p['pageprops']
            v=sum(x or 0 for x in (p.get('pageviews') or {}).values())
            out[t]={'v':v,'dis':dis,'to':u}
        time.sleep(0.2)
        if i%1000==0:print(i,file=sys.stderr)
    return out
if __name__=='__main__':
    ts=json.load(open(sys.argv[1]));json.dump(views(ts),open(sys.argv[2],'w'),ensure_ascii=False)
