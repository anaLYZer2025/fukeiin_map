#!/usr/bin/env node
/* スマホの灰色のつまみ：離した所でそのまま止まる（Alice 12-21・12-26）。マイリスト・自分のリスト・県の一覧、長いカードを開いている時も。
   著作権表示がカードに重ならないこと、行を押しても決めた高さが変わらないことも見る。
   使い方: node tools/regress/bar_free.js [390|360|320] （SITE=http://localhost:8765/ 、SHOT=画像の置き場、1つ約40秒。失敗で終了コード1） */
const {chromium}=require('playwright');const U=process.env.SITE||'http://localhost:8765/',SH=process.env.SHOT;let bad=0;const ok=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)));if(!c)bad=1};
(async()=>{const b=await chromium.launch({proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'localhost'}:undefined});
const run=async(w,h,dark)=>{const T=w+'×'+h+(dark?' 暗':'')+'：',c=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,locale:'ja-JP',colorScheme:dark?'dark':'light',deviceScaleFactor:SH?2:1});await c.route(/script\.google|tile\.openstreetmap/,r=>r.abort());const p=await c.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>ok(T+'エラーなし',false,String(e).slice(0,200)));
 const ready=()=>p.waitForFunction(()=>window.fk&&document.querySelectorAll('#list button[data-id]').length>5);
 await p.addInitScript(()=>{for(const k of ['intro','hint','lsbub','locbub','zoom-hint','swipe-hint','thhint'])localStorage.setItem(`fukeiin-${k}-v1`,'1');localStorage.setItem('fukeiin-gal-v1','0')});
 await p.goto(U+'#pref-29');await ready();
 await p.evaluate(()=>{const i=fk.mk().filter(m=>m.o).map(m=>m.o.id);localStorage.setItem('fukeiin-mylist-v1',JSON.stringify({want:i.slice(0,30),been:[]}));localStorage.setItem('fukeiin-lists-v1',JSON.stringify({lists:[{id:'a1',name:'奈良',memo:'',ids:i.slice(0,24)}]}))});
 await p.reload();await ready();await p.waitForTimeout(700);
 const I=()=>p.evaluate(()=>{const q=e=>{const r=document.querySelector(e)?.getBoundingClientRect();return r&&r.height?[Math.round(r.top),Math.round(r.bottom),Math.round(r.left),Math.round(r.right)]:null},a=document.querySelector('.leaflet-control-attribution'),k=q('.leaflet-popup-content-wrapper'),t=q('.leaflet-control-attribution');return {bar:q('#xph')?.[0],card:k,at:t,ov:!!(k&&t&&getComputedStyle(a).visibility!=='hidden'&&t[0]<k[1]&&t[1]>k[0]&&t[2]<k[3]&&t[3]>k[2])}});
 const to=async y=>{const r=await p.locator('#xph').boundingBox(),x=w/2,o=r.y+8;await p.mouse.move(x,o);await p.mouse.down();for(let i=1;i<=6;i++){await p.mouse.move(x,o+(y-r.y)*i/6);await p.waitForTimeout(16)}const s=await I();await p.mouse.up();await p.waitForTimeout(900);return [s,await I()]};
 const free=async n=>{for(const k of [.62,.42,.33,.55]){const [s,e]=await to(h*k);ok(T+n+' '+k+' で止まる',Math.abs(s.bar-h*k)<4&&Math.abs(e.bar-s.bar)<=2,[h*k,s,e])}};
 await p.locator('.mlbtn').first().evaluate(e=>e.click());await p.waitForFunction(()=>location.hash==='#mylist');await p.waitForTimeout(900);await free('マイリスト');
 const y0=(await I()).bar;await p.locator('#list > li > button[data-id]').nth(1).click();await p.waitForTimeout(900);ok(T+'行を押しても高さはそのまま',Math.abs((await I()).bar-y0)<=2,[y0,await I()]);await p.locator('#list li.xp .xpc').click();await p.waitForTimeout(500);
 await p.evaluate(()=>{const b=[...document.querySelectorAll('#side button,#side [data-list],#side li')].find(e=>/^奈良/.test(e.textContent.trim())&&(e.dataset.ls||e.dataset.lid||e.dataset.list||e.matches('.lsrow,[data-lo]')));b&&b.click()});await p.waitForTimeout(700);
 await to(h*.8);
 /* 中の文がいちばん長い局のカードを開く */await p.evaluate(()=>{const m=fk.mk().filter(m=>m.o).sort((a,b)=>(b.o.d||'').length-(a.o.d||'').length)[0];m.openPopup()});await p.waitForTimeout(1500);const o=await I();ok(T+'カードが開き、著作権表示は重ならない',o.card&&!o.ov,o);
 {const [s,e]=await to(Math.min(o.card[1]+24,h*.78));ok(T+'カードのすぐ下で止まり、カードは縮まない',Math.abs(e.bar-s.bar)<=2&&e.card&&!e.ov&&e.card[1]<=e.bar+20&&(e.bar<o.card[1]||Math.abs(e.card[1]-o.card[1])+Math.abs(e.card[0]-o.card[0])<=2),[o,s,e]);if(SH)await p.screenshot({path:`${SH}/free_${w}_${dark?'dark':'light'}.png`})}
 {const [s,e]=await to(h*.5);ok(T+'カードを開いたまま上げても戻らない',Math.abs(e.bar-s.bar)<=2&&!e.ov,[s,e])}
 await p.evaluate(()=>{fk.map.closePopup()});await p.waitForTimeout(700);ok(T+'カードを閉じても高さはそのまま',Math.abs((await I()).bar-h*.5)<=3,await I());ok(T+'閉じると著作権表示が出る',await p.evaluate(()=>getComputedStyle(document.querySelector('.leaflet-control-attribution')).visibility==='visible'));
 await p.goto(U+'#pref-29');await p.reload();await ready();await p.waitForTimeout(600);await p.locator('#list > li > button[data-id]').first().click();await p.waitForTimeout(900);await free('県の一覧');await c.close()};
const o=+process.argv[2];for(const a of [[390,700],[360,640,true],[320,568]])if(!o||o===a[0])await run(...a);await b.close();process.exit(bad)})();
