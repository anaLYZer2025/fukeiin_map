/* 復元用リンク r4（「行った」を付けた日つき）とファイルの点検。使い方: node tools/backup_date_test.js http://localhost:8765/ */
const {chromium}=require('playwright');const fs=require('fs'),os=require('os'),path=require('path');
const U=process.argv[2]||'http://localhost:8765/';
const FAV='fukeiin-mylist-v1',LST='fukeiin-lists-v1';
const LS=[{id:'t1',name:'旅A',memo:'メモ',ids:[11951,12009],v:1}];
(async()=>{const b=await chromium.launch();let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+x))};
 const env=async(fav,lists)=>{const c=await b.newContext();await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
  await c.addInitScript(([f,l,F,L])=>{if(sessionStorage.getItem('x'))return;sessionStorage.setItem('x',1);localStorage.setItem('fukeiin-intro-v1','1');localStorage.setItem(F,JSON.stringify(f));localStorage.setItem(L,JSON.stringify({lists:l}))},[fav,lists,FAV,LST]);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));return p};
 const open=async(p,h)=>{await p.goto(U+h);await p.waitForFunction(()=>typeof backupLink==='function'&&document.querySelector('#side .mkt'))};
 const fav=p=>p.evaluate(F=>JSON.parse(localStorage.getItem(F)),FAV);
 const srt=o=>JSON.stringify(Object.entries(o||{}).sort());
 const link=async(f,l)=>{const p=await env(f,l);await open(p,'#mylist');const u=await p.evaluate(()=>backupLink());await p.context().close();return u.slice(u.indexOf('#'))};
 const restore=async(h,f={want:[],been:[]})=>{const p=await env(f,[]);await open(p,h);const w=await p.waitForSelector('.bsheet .bcard');const t=await w.innerText();const k=await p.$('.bsheet [data-a=ok]');if(k){await k.click();await p.waitForTimeout(300)}const r={t,f:await fav(p),l:await p.evaluate(L=>JSON.parse(localStorage.getItem(L)).lists,LST),h:await p.evaluate(()=>location.hash),errs:p.errs};await p.context().close();return r};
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
 /* 5. 全国の局から300局・30日分：全部戻る */
 {const p=await env({want:[],been:[]},[]);await open(p,'#mylist');const ids=await p.evaluate(()=>Object.values(fk.data().DATA).flat().filter((o,i)=>i%38===0).slice(0,300).map(o=>o.id));await p.context().close();
  const a={};ids.forEach((i,k)=>a[i]='2026-11-'+String(k%30+1).padStart(2,'0'));const big=await link({want:[],been:ids,beenAt:a},[]);r=await restore(big);
  ok('300局・30日分（'+big.length+'字）',ids.length===300&&srt(r.f.beenAt)===srt(a))}
 /* 6. ファイル */
 {const f=path.join(os.tmpdir(),'bkdate.json');const p=await env(src,LS);await open(p,'#mylist');const [d]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>exportFavs())]);await d.saveAs(f);await p.context().close();
  const q=await env({want:[],been:[]},[]);await open(q,'#mylist');await q.evaluate(t=>importFavs(new File([t],'a.json')),fs.readFileSync(f,'utf8'));await q.waitForTimeout(500);const g=await fav(q);ok('ファイルでも日付が戻る',srt(g.beenAt)===srt(at),JSON.stringify(g));await q.context().close()}
 await b.close();console.log(bad?`失敗 ${bad}`:'全部合格');process.exit(bad?1:0)})();
