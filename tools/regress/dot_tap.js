#!/usr/bin/env node
/* 局の点が押せるか（Alice 12-24：スマホで泉大津局の点が押せない）。検索 → 一覧の行を開く → 上の帯の点／広げた地図の点を、
   真ん中と 10px・20px ずれた所で押す。赤い輪・局名の札・青い現在地の印が点の上にあっても押せること、
   点から遠い所を押した時は今までどおり（帯＝広がるだけ、全国＝地方へ）を調べる。
   使い方: node tools/regress/dot_tap.js [名前の先頭] （http://localhost:8765/ にこのフォルダを出しておく。約1分。失敗があれば終了コード1） */
const {chromium}=require('playwright');const U=process.env.SITE||'http://localhost:8765/',ONLY=process.argv[2];let fail=0;
const HIT='泉大津';
/* [名前, ページ, 状態, ずれ(px), 期待, 追加] 期待：card=その局のカード／wide=カードなしで地図が広がる／region=地方へ */
const J=[];
for(const [n,h] of [['pref','#pref-28'],['japan',''],['region','#region-kinki']])for(const st of ['strip','wide'])for(const d of [0,10,20])J.push([`${n} ${st} ${d}px`,h,st,d,'card',{}]);
J.push(['strip-dark 10px','#pref-28','strip',10,'card',{dark:1}],['strip-label 赤い局名の札','#pref-28','strip','label','card',{}],['strip-far 点から遠い所','#pref-28','strip',70,'wide',{}],
 ['japan-far 点から遠い所（四国）','','list',[33.6,133.3],'region',{}],['me 現在地の印の下の点','#pref-27','me',0,'card',{geo:1}],['me 現在地の印の下の点 10px','#pref-27','me',10,'card',{geo:1}],['me-dark','#pref-27','me',10,'card',{geo:1,dark:1}]);
(async()=>{const b=await chromium.launch();const jobs=J.filter(j=>!ONLY||j[0].startsWith(ONLY));
const run=async([name,hash,st,d,want,o])=>{const c=await b.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true,locale:'ja-JP',colorScheme:o.dark?'dark':'light'});let r='';
 try{await c.route(u=>!/^(localhost|127\.0\.0\.1)$/.test(u.hostname)&&!process.env.SITE,r=>r.abort());
 await c.addInitScript(()=>{for(const k of ['fukeiin-hint-v1','fukeiin-swipe-hint-v1','fukeiin-zoom-hint-v1','fukeiin-thhint-v1','fukeiin-intro-v1','fukeiin-lsbub-v1','fukeiin-locbub-v1'])localStorage.setItem(k,'1')});
 const p=await c.newPage(),W=ms=>p.waitForTimeout(ms);p.setDefaultTimeout(20000);p.on('pageerror',e=>{r+=' pageerror '+e.message});
 await p.goto(U+hash);await p.waitForFunction(()=>window.fk);await W(2000);
 if(o.geo){const ll=await p.evaluate(n=>{const f=fk.mk().find(m=>m.o.n===n).getLatLng();return {latitude:f.lat,longitude:f.lng}},HIT);await c.grantPermissions(['geolocation']);await c.setGeolocation({...ll,accuracy:20});await p.locator('.locb a').tap();await W(2500);await p.evaluate(()=>{scrollTo(0,0);fk.map.closePopup()});await W(500)}
 else{await p.locator('[data-mode=motif]').first().click();await p.fill('#q','羊');await p.press('#q','Enter');await W(2500);
  await p.evaluate(()=>{for(const b of document.querySelectorAll('#list button[aria-expanded=false]'))if(b.innerText.includes('大阪'))b.click()});await W(700);
  if(st==='list'){await p.evaluate(()=>scrollTo(0,0));await W(500)}else{
  await p.locator('#list button[data-id]',{hasText:HIT}).first().evaluate(e=>e.click());await W(1200);if(st==='wide'){await p.touchscreen.tap(40,170);await W(900)}}}
 const q=await p.evaluate(([n,g])=>{const m=fk.map,R=m.getContainer().getBoundingClientRect();let r=null;m.eachLayer(l=>{if(l.o&&l.getRadius&&l.o.n===n){const q=m.latLngToContainerPoint(l.getLatLng());r=[q.x+R.x,q.y+R.y]}});const b=document.querySelector('.xplb')?.getBoundingClientRect();return {r,b:b&&[b.x+b.width/2,b.y+b.height/2],g:g&&(q=>[q.x+R.x,q.y+R.y])(m.latLngToContainerPoint(g)),h:location.hash}},[HIT,Array.isArray(d)?d:null]);
 if(!q.r)throw Error('点がない');const at=d==='label'?q.b:q.g?q.g:d>30?[q.r[0]-d,q.r[1]]:[q.r[0]+d*.8,q.r[1]+d*.6];
 await p.touchscreen.tap(...at);if(want==='card')await p.waitForFunction(n=>{const P=fk.map._popup;return P&&fk.map.hasLayer(P)&&P._source&&P._source.o&&P._source.o.n===n},HIT,{timeout:5000}).catch(()=>{});await W(want==='card'?400:1300);
 const s=await p.evaluate(()=>{const m=fk.map,P=m._popup;return {pop:P&&m.hasLayer(P)&&P._source&&P._source.o?P._source.o.n:null,h:location.hash,mh:document.getElementById('map').offsetHeight}});
 const ok=want==='card'?s.pop===HIT&&s.h===q.h:want==='wide'?!s.pop&&s.mh>300&&s.h===q.h:!s.pop&&/^#region-/.test(s.h);
 if(!ok||r)fail++;console.log((ok&&!r?'PASS ':'FAIL ')+name+(ok&&!r?'':' '+JSON.stringify({at,...s})+r))}catch(e){fail++;console.log('FAIL '+name+' '+e.message.split('\n')[0])}await c.close()};
await Promise.all([0,1,2,3,4,5].map(async()=>{while(jobs.length)await run(jobs.shift())}));await b.close();console.log(fail?'FAIL '+fail:'ALL PASS');process.exit(fail?1:0)})();
