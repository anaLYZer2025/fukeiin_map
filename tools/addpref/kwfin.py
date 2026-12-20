# kw_auto.json を掃除し、D/kwfix.txt（id 語 語…＝その局のキーワードを丸ごと置き換え, +id 語…＝追加, -id 語…＝削除）を当てて kw.json
import json,re
import os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from legacy import *
a=json.load(open(D+'kw_auto.json'))
BAD={'その北側','北側','外観','シンボル','町のシンボル','丸亀市のシンボル','一つ','全景','江戸時代末期','輪かく','かぶ','描く','天空','寄勝','重要文化財','国の重要文化財','境内','本堂','河川敷','至る海岸','新さぬき百景の一つ'}
def clean(w):
    w=w.strip('」「『』 　')
    w=re.sub(r'(を背|をバック|を前景|を描いた|を描いたもの|を描く)$','',w)
    w=re.sub(r'^(咲きほこる|古くから伝わる|広がる|建つ|浮ぶ|先駆者|郷土芸能|天然記念物の|町花の?|市花の?|町木の?|高瀬特産の|国立公園|瀬戸内海国立公園|伝統ある|景勝地|讃岐仏生山|標高\d+メートルの|全国大半の生産高をほこる)','',w)
    out=[]
    for p in re.split(r'[（）()”"]',w):
        p=p.strip('」「『』 　の')
        if p and p not in BAD and not re.search(r'[をにがは]$',p) and len(p)>=1: out.append(p)
    return out
fix={};add={};rm={}
if os.path.exists(D+'kwfix.txt'):
    for l in open(D+'kwfix.txt'):
        p=l.split()
        if not p: continue
        if p[0][0]=='+': add[p[0][1:]]=p[1:]
        elif p[0][0]=='-': rm[p[0][1:]]=p[1:]
        else: fix[p[0]]=p[1:]
out={}
for i,v in a.items():
    ws=fix.get(i)
    if ws is None:
        ws=[]
        for w in v.split(): ws+=clean(w)
        ws+=add.get(i,[]);ws=[w for w in ws if w not in rm.get(i,[])]
    seen=[];[seen.append(w) for w in ws if w and w not in seen]
    out[i]=' '.join(seen)
json.dump(out,open(D+'kw.json','w'),ensure_ascii=False,indent=0)
if __name__=='__main__':
    o={str(x['id']):x['n'] for x in json.load(open(D+'pref.json'))}
    for i,v in out.items(): print(i,o[i],'=>',v)
