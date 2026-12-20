import json,urllib.request,urllib.error,urllib.parse,time,sys
UA={'User-Agent':'fukeiin-map place popularity (github.com/anaLYZer2025/fukeiin_map)'}
def api(titles,cont=None):
    q={'action':'query','format':'json','formatversion':'2','redirects':'1','prop':'pageviews|pageprops','ppprop':'disambiguation','pvipdays':'60','titles':'|'.join(titles),'maxlag':'5'}
    if cont:q.update(cont)
    for t in range(8):
        try:
            r=urllib.request.urlopen(urllib.request.Request('https://ja.wikipedia.org/w/api.php?'+urllib.parse.urlencode(q),headers=UA),timeout=60)
            return json.load(r)
        except urllib.error.HTTPError as e:
            ra=int(e.headers.get('Retry-After') or 10);print('retry',e.code,ra,file=sys.stderr,flush=True);time.sleep(min(ra,60)+1)
        except Exception as e:
            print('retry',e,file=sys.stderr,flush=True);time.sleep(5*(t+1))
    return {}
def views(titles):
    out={}
    titles=list(dict.fromkeys(titles))
    for i in range(0,len(titles),50):
        b=titles[i:i+50];j={};cont={}
        for _ in range(30):
            r=api(b,cont);qq=r.get('query',{})
            if not j:j=qq
            else:
                pp={p['title']:p for p in j.get('pages',[])}
                for p in qq.get('pages',[]):
                    if p.get('pageviews') and p['title'] in pp:
                        pp[p['title']].setdefault('pageviews',{});pp[p['title']]['pageviews'].update(p['pageviews'])
            if 'continue' not in r:break
            cont=r['continue'];time.sleep(0.5)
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
        time.sleep(1.0)
        if i%500==0:print(i,file=sys.stderr,flush=True);json.dump(out,open(OUT,'w'),ensure_ascii=False)
    return out
OUT='pv_part.json'
if __name__=='__main__':
    ts=json.load(open(sys.argv[1]));k,n=int(sys.argv[3]),int(sys.argv[4]);ts=ts[k::n];OUT=sys.argv[2]
    json.dump(views(ts),open(OUT,'w'),ensure_ascii=False)
