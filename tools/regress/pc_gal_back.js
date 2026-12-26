#!/usr/bin/env node
/* PC：ギャラリー →「地図へ」→ カードを ✕ で閉じても地図のまま。ボタンは出さず、「ギャラリー」のタブ・ブラウザの戻るで同じ図案・同じ位置へ（Alice 12-27）。
   別のカードを開いた後、カードを開いたまま、カードを閉じた後、図案のダブルクリックも見る。左上は上の階層のまま。
   使い方: node tools/regress/pc_gal_back.js （SITE=http://localhost:8765/ 、SHOT=画像の置き場、約40秒。失敗で終了コード1） */
const {chromium}=require('playwright');const U=process.env.SITE||'http://localhost:8765/',SH=process.env.SHOT;let bad=0;const ok=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)));if(!c)bad=1};
(async()=>{const b=await chromium.launch({proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'localhost'}:undefined});
const run=async([hash,q,how,cs])=>{const T=`${hash||'全国'} ${q||'検索なし'} ${how}：`,c=await b.newContext({viewport:{width:1440,height:900},locale:'ja-JP',colorScheme:cs||'light',deviceScaleFactor:SH?2:1});await c.route(/script\.google/,r=>r.abort());const p=await c.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>ok(T+'エラーなし',false,String(e).slice(0,200)));const W=t=>p.waitForTimeout(t);
 try{await p.addInitScript(()=>{for(const k of ['intro','hint','lsbub','locbub','zoom-hint','swipe-hint','thhint'])localStorage.setItem(`fukeiin-${k}-v1`,'1');localStorage.setItem('fukeiin-gal-v1','0')});
 await p.goto(U+hash);await p.waitForFunction(()=>window.fk&&document.querySelector('.qtabs'));await W(900);
 if(q){await p.locator('[data-mode=motif]').first().click();await p.fill('#q',q);await p.press('#q','Enter');await W(1800)}
 await p.locator('.gseg [data-gv=g]').first().evaluate(e=>e.click());await W(1200);await p.evaluate(()=>{document.getElementById('gview').scrollTop=700});await W(700);
 const S=()=>p.evaluate(()=>{const g=document.getElementById('gview'),m=document.getElementById('mapback'),l=document.getElementById('lbk');return {gal:document.body.classList.contains('galv'),y:g?Math.round(g.scrollTop):null,sel:+document.querySelector('#gview .gt.sel')?.dataset.gid||null,pop:fk.map._popup?.isOpen()?fk.map._popup._source?.o?.id:null,back:m&&m.offsetWidth?m.textContent.trim():null,two:!!l&&!l.offsetWidth&&!!document.querySelector('.gseg [data-gv=g]')?.offsetWidth,q:document.getElementById('q').value,h:location.hash,on:document.querySelector('.gseg [aria-pressed=true]')?.dataset.gv}});
 const t=p.locator('#gview .gt[data-gid]').nth(6),id=+await t.getAttribute('data-gid');if(how==='ダブルクリック'){await t.dblclick();await W(600)}else{await t.click();await W(700);var a=await S();await p.locator('#list li.xp .xpm').click()}await W(1800);
 const m=await S();ok(T+'地図とカード',!m.gal&&m.pop===id&&m.two&&m.back!=='ギャラリーに戻る',m);if(SH&&how==='✕')await p.screenshot({path:`${SH}/pg1_${cs||'light'}.png`});
 if(how==='別のカード'){await p.evaluate(id=>{const c=fk.map.getCenter(),m=fk.mk().filter(m=>m.o&&m.o.id!==id&&m._map).sort((a,b)=>a.getLatLng().distanceTo(c)-b.getLatLng().distanceTo(c))[0];m.openPopup()},id);await W(1200)}
 if(how!=='カードのまま'){await p.locator('.leaflet-popup-close-button').last().click();await W(1200);const x=await S();ok(T+'✕ は閉じるだけ',!x.gal&&!x.pop&&x.two,x);if(SH&&how==='✕')await p.screenshot({path:`${SH}/pg2_${cs||'light'}.png`})}
 if(how==='ブラウザ')await p.goBack();else await p.locator('.gseg [data-gv=g]').click();await W(1500);const z=await S();ok(T+'元の図案・位置',z.gal&&z.sel===id&&z.on==='g'&&z.q===m.q&&z.h===m.h&&(!a||Math.abs(z.y-a.y)<=4)&&!z.two,[a,z]);
 /* もう一度往復しても同じ */await p.locator('#list li.xp .xpm').click();await W(1500);await p.locator('.gseg [data-gv=g]').click();await W(1200);const y=await S();ok(T+'2回目も同じ',y.gal&&y.sel===id&&Math.abs(y.y-z.y)<=4,[z,y])
 }catch(e){ok(T+'最後まで動く',false,String(e).slice(0,1500))}await c.close()};
const J=process.env.JOBS?JSON.parse(process.env.JOBS):[['#pref-13','','✕'],['#pref-13','','✕','dark'],['#pref-13','桜','ブラウザ'],['#pref-26','','別のカード'],['','灯台','カードのまま'],['#region-kinki','鹿','ダブルクリック'],['','富士山','✕2']];await Promise.all([0,1,2].map(async()=>{while(J.length)await run(J.shift())}));await b.close();process.exit(bad)})();
