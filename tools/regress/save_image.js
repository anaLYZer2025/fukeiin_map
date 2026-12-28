#!/usr/bin/env node
/* 「画像で保存」（米色・紺）と「足あとマップを作成」が最後まで描けて保存できるか。
   node tools/regress/save_image.js http://localhost:8765/          普通のブラウザ
   OLD=/path/to/chrome98 node tools/regress/save_image.js http://…  古いブラウザ（パソコン版 WeChat 相当。入手先は Chromium snapshots 950363）
   roundRect がない環境は OLD がなくても別に1回まわして、普通の絵と1画素も違わないことを見る */
const{chromium}=require('playwright'),url=(process.argv[2]||'http://localhost:8765/').replace(/\/?$/,'/');
let ng=0;const ok=(n,c,x='')=>{console.log((c?'PASS ':'FAIL ')+n,c?'':x);if(!c)ng++};
const LIST=[399,11917,11966,11964,783,11980,539,11935,11936,11878];
async function one(tag,opt,strip){const b=await chromium.launch(opt),p=await(await b.newContext({viewport:{width:900,height:800},locale:'ja-JP',acceptDownloads:true})).newPage(),er=[],r={};p.setDefaultTimeout(30000);p.on('pageerror',e=>er.push(e.message));
 if(strip)await p.addInitScript(()=>{delete CanvasRenderingContext2D.prototype.roundRect});
 await p.addInitScript(ids=>{window._albOn=1;if(location.protocol==='about:')return;localStorage.setItem('fukeiin-intro-v1','1');localStorage.setItem('fukeiin-mylist-v1',JSON.stringify({want:ids.slice(0,5),been:ids.slice(5)}));localStorage.setItem('fukeiin-lists-v1',JSON.stringify({lists:[{id:'k',name:'京都旅行10選',memo:'春の旅',ids,v:1,m:1}]}));
  const T=HTMLCanvasElement.prototype.toBlob;window._b=null;HTMLCanvasElement.prototype.toBlob=function(...a){window._b=this.toDataURL();return T.apply(this,a)}},LIST);
 const tap=async q=>{const h=await p.waitForFunction(q=>[...document.querySelectorAll('button')].find(e=>e.offsetWidth&&!e.disabled&&new RegExp(q).test(e.textContent.trim())),q);await h.evaluate(e=>e.click());await p.waitForTimeout(700)};
 const pic=async()=>{await p.waitForFunction(()=>window._b,null,{timeout:8000}).catch(()=>{});return p.evaluate(()=>{const d=window._b;window._b=null;return d})};
 const file=async f=>{const w=p.waitForEvent('download',{timeout:8000}).then(d=>d.suggestedFilename()).catch(()=>'');await f();return w};
 try{await p.goto(url+'#mylist',{waitUntil:'commit'});await p.waitForFunction(()=>window.fk&&typeof openAlbum==='function');await p.waitForTimeout(2500);
  await tap('^リスト$');await tap('京都旅行');await tap('^画像で保存');await p.waitForFunction(()=>{const g=[...document.querySelectorAll('.albs button')].find(e=>/^画像を保存/.test(e.textContent));return g&&!g.disabled},null,{timeout:20000}).catch(()=>{});
  for(const s of['a','b']){await p.evaluate(s=>{window._b=null;document.querySelector('.als [data-st="'+s+'"]').click()},s);await p.waitForTimeout(700);r['list_'+s]=await pic();ok(`${tag} リストの画像 ${s==='a'?'紺':'米色'}`,r['list_'+s])}
  ok(`${tag} リストの画像を保存`,/\.png$/.test(await file(()=>tap('^画像を保存'))));
  await p.goto('about:blank');await p.goto(url+'#mylist',{waitUntil:'commit'});await p.waitForFunction(()=>window.fk&&typeof openAlbum==='function');await p.waitForTimeout(2000);
  await tap('^行った');await tap('^足あとマップ$');await p.waitForSelector('.ashmk');await p.evaluate(()=>{window._b=null;document.querySelector('.ashmk').click()});r.ash=await pic();ok(`${tag} 足あとマップを作成`,r.ash);
  if(process.env.OUT&&r.ash)for(const k in r)r[k]&&require('fs').writeFileSync(`${process.env.OUT}/${tag}_${k}.png`,Buffer.from(r[k].split(',')[1],'base64'));
 }catch(e){ok(`${tag} 操作`,false,e.message.split('\n')[0])}
 ok(`${tag} エラーなし`,!er.length,[...new Set(er)].slice(0,3).join(' | '));await b.close();return r}
(async()=>{const J=[one('普通',{}),one('roundRectなし',{},1)];if(process.env.OLD)J.push(one('古い',{executablePath:process.env.OLD,args:['--headless','--no-sandbox']}));
 const[a,b]=await Promise.all(J);for(const k of['list_a','list_b','ash'])ok('同じ絵 '+k,a[k]&&a[k]===b[k]);process.exit(ng?1:0)})();
