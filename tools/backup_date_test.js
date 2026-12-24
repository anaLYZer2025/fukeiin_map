/* 復元用リンク r4（「行った」を付けた日つき）とファイルの点検。使い方: node tools/backup_date_test.js http://localhost:8765/ */
const {chromium}=require('playwright');const fs=require('fs'),os=require('os'),path=require('path');
const U=process.argv[2]||'http://localhost:8765/';
const FAV='fukeiin-mylist-v1',LST='fukeiin-lists-v1';
const LS=[{id:'t1',name:'旅A',memo:'メモ',ids:[11951,12009],v:1}];
(async()=>{const b=await chromium.launch();let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+x))};
 const env=async(fav,lists,tz)=>{const c=await b.newContext(tz?{timezoneId:tz}:{});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
  await c.addInitScript(([f,l,F,L])=>{if(sessionStorage.getItem('x'))return;sessionStorage.setItem('x',1);localStorage.setItem('fukeiin-intro-v1','1');localStorage.setItem(F,JSON.stringify(f));localStorage.setItem(L,JSON.stringify({lists:l}))},[fav,lists,FAV,LST]);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));return p};
 const open=async(p,h)=>{await p.goto(U+h);await p.waitForFunction(()=>typeof backupLink==='function'&&document.querySelector('#side .mkt'))};
 const fav=p=>p.evaluate(F=>JSON.parse(localStorage.getItem(F)),FAV);
 const srt=o=>JSON.stringify(Object.entries(o||{}).sort());
 const link=async(f,l,tz)=>{const p=await env(f,l,tz);await open(p,'#mylist');const u=await p.evaluate(()=>backupLink());await p.context().close();return u.slice(u.indexOf('#'))};
 const restore=async(h,f={want:[],been:[]},tz)=>{const p=await env(f,[],tz);await open(p,h);const w=await p.waitForSelector('.bsheet .bcard');const t=await w.innerText();const k=await p.$('.bsheet [data-a=ok]');if(k){await k.click();await p.waitForTimeout(300)}const r={t,f:await fav(p),l:await p.evaluate(L=>JSON.parse(localStorage.getItem(L)).lists,LST),h:await p.evaluate(()=>location.hash),errs:p.errs};await p.context().close();return r};
 /* 1. 日付あり・なしが混ざる。順番がばらばらでも局と日付が合う */
 const at={12002:'2026-12-23',539:'2026-12-24',399:'2026-12-23'},src={want:[399,11966],been:[12002,539,783,399],beenAt:at};
 const h=await link(src,LS);ok('日付があれば r4',h.startsWith('#r4='),h);
 let r=await restore(h);ok('日付が戻る',srt(r.f.beenAt)===srt(at),JSON.stringify(r.f));
 ok('日付のない局に今日を入れない',!r.f.beenAt[783]);
 ok('お気に入り・行った・リスト',r.f.want.length===2&&r.f.been.length===4&&r.l.length===1&&r.l[0].memo==='メモ'&&r.l[0].ids.join()==='11951,12009',JSON.stringify(r));
 ok('済んだらリンクを消す',r.h==='#mylist',r.h);ok('エラーなし',!r.errs.length,r.errs.join());
 /* 2. すでにある日付は上書きしない。日付のない局には足す */
 r=await restore(h,{want:[],been:[539,12002],beenAt:{539:'2026-01-02'}});ok('前からの日付を守り、ない分だけ足す',r.f.beenAt[539]==='2026-01-02'&&r.f.beenAt[12002]==='2026-12-23',JSON.stringify(r.f));
 /* 3. 日付が1つもなければ r3 のまま */
 const h3=await link({want:[399],been:[539]},LS);ok('日付がなければ r3',h3.startsWith('#r3='),h3);
 r=await restore(h3);ok('r3 も読める・日付は入れない',r.f.been.join()==='539'&&srt(r.f.beenAt)==='[]',JSON.stringify(r.f));
 /* 4. 途中で切れたリンクは読み込まない */
 r=await restore(h.slice(0,-6));ok('切れたリンク',/読み込めませんでした/.test(r.t)&&!r.f.been.length,r.t);
 /* 5. 2020年より前・うるう日・日付なしの混在。作る側と開く側の時差が違っても日がずれない */
 {const D={399:'1900-01-01',539:'1931-07-10',783:'2019-12-31',11878:'2020-01-01',11917:'2020-02-29',11935:'2024-02-29',11936:'1900-02-28',11939:'2099-12-31'},been=[...Object.keys(D).map(Number),11964,11966];
  for(const [x,y] of [['Asia/Tokyo','America/Los_Angeles'],['America/Los_Angeles','Pacific/Kiritimati']]){r=await restore(await link({want:[],been,beenAt:D},[],x),undefined,y);
   ok(`古い日付・うるう日（${x} → ${y}）`,r.f.been.length===been.length&&srt(r.f.beenAt)===srt(D),JSON.stringify(r.f.beenAt))}}
 /* 6. 全国の2000局（日付は1900〜2026年、7局に1局は日付なし）：リンクとファイルの両方で、局・日付・リストの順番が全部戻る */
 {const p=await env({want:[],been:[]},[]);await open(p,'#mylist');const ids=await p.evaluate(()=>Object.values(fk.data().DATA).flat().filter((o,i)=>i%5===0).slice(0,2000).map(o=>o.id));await p.context().close();
  const a={};ids.forEach((i,k)=>{if(k%7)a[i]=new Date(Date.UTC(1900,0,1)+(k*23)%46300*864e5).toISOString().slice(0,10)});const want=ids.filter((i,k)=>k%3===0),l=[{id:'t9',name:'順番',memo:'',ids:ids.slice(0,500).reverse(),v:1}],f={want,been:ids,beenAt:a};
  const same=x=>JSON.stringify([...x.f.want].sort((m,n)=>m-n))===JSON.stringify([...want].sort((m,n)=>m-n))&&JSON.stringify([...x.f.been].sort((m,n)=>m-n))===JSON.stringify([...ids].sort((m,n)=>m-n))&&srt(x.f.beenAt)===srt(a)&&x.l.length===1&&x.l[0].ids.join()===l[0].ids.join();
  const big=await link(f,l);r=await restore(big);ok(`2000局のリンク（${big.length}字）`,ids.length===2000&&same(r));
  const q=await env(f,l);await open(q,'#mylist');ok('長い時はファイルをすすめる',await q.evaluate(()=>bkLong()));const [d]=await Promise.all([q.waitForEvent('download'),q.evaluate(()=>exportFavs())]);const fp=path.join(os.tmpdir(),'bk2000.json');await d.saveAs(fp);await q.context().close();
  const z=await env({want:[],been:[]},[]);await open(z,'#mylist');await z.evaluate(t=>importFavs(new File([t],'a.json')),fs.readFileSync(fp,'utf8'));await z.waitForTimeout(800);ok('2000局のファイル',same({f:await fav(z),l:await z.evaluate(L=>JSON.parse(localStorage.getItem(L)).lists,LST)}));await z.context().close()}
 /* 7. ファイル */
 {const f=path.join(os.tmpdir(),'bkdate.json');const p=await env(src,LS);await open(p,'#mylist');const [d]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>exportFavs())]);await d.saveAs(f);await p.context().close();
  const q=await env({want:[],been:[]},[]);await open(q,'#mylist');await q.evaluate(t=>importFavs(new File([t],'a.json')),fs.readFileSync(f,'utf8'));await q.waitForTimeout(500);const g=await fav(q);ok('ファイルでも日付が戻る',srt(g.beenAt)===srt(at),JSON.stringify(g));await q.context().close()}
 await b.close();console.log(bad?`失敗 ${bad}`:'全部合格');process.exit(bad?1:0)})();
