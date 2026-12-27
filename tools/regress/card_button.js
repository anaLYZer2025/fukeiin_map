#!/usr/bin/env node
/* カードが地図の右上のボタン（〇〇で探す）に重なる時：開いている間はカードが上、閉じる0.2秒の間はボタンの隠れた所がカードと逆の濃さで現れ、
   終わったら写し（data-gh）も切り抜きも残らない（Alice 12-25）。使い方: node tools/regress/card_button.js（http://localhost:8765/。約15秒） */
const {chromium}=require('playwright');const U=process.env.SITE||'http://localhost:8765/',SHOT=process.env.SHOT;let fail=0;
(async()=>{const b=await chromium.launch(process.env.SHOT&&process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY,bypass:'localhost'}}:{});
await Promise.all([[1,0],[1,1],[0,0]].map(async([ph,dk])=>{const T=(ph?'phone':'pc')+(dk?' dark':''),ok=(n,c,s)=>{if(!c)fail++;console.log((c?'PASS ':'FAIL ')+T+' '+n+(c?'':' '+JSON.stringify(s)))};
 const c=await b.newContext({viewport:ph?{width:360,height:740}:{width:1440,height:900},isMobile:!!ph,hasTouch:!!ph,deviceScaleFactor:SHOT?2:1,locale:'ja-JP',colorScheme:dk?'dark':'light',ignoreHTTPSErrors:!!SHOT});if(!SHOT&&!process.env.SITE)await c.route(u=>u.hostname!=='localhost',r=>r.abort());
 await c.addInitScript(()=>{for(const k of ['hint','swipe-hint','zoom-hint','thhint','intro','lsbub'])localStorage.setItem('fukeiin-'+k+'-v1','1')});
 const p=await c.newPage(),W=m=>p.waitForTimeout(m);p.on('pageerror',e=>ok('pageerror '+e.message,false));await p.goto(U+(process.env.PAGE||'')+'#pref-29');await p.waitForFunction(()=>window.fk);await W(3500);
 /* 京都府に近い奈良市の局：地図の中心が県の外に出て「京都府で探す」が出る */
 await p.evaluate(()=>{const B=[...document.querySelectorAll('#list button[data-id]')].filter(x=>/奈良/.test(x.textContent)&&x.offsetParent);B[0].click()});await W(1500);if(ph)await p.evaluate(()=>document.querySelector('#list li.xp button.xpm').click());await W(2500);
 /* カードの右上がボタンに半分かかる所まで地図を動かす */const R=()=>p.evaluate(()=>{const q=document.querySelector('.leaflet-popup-content-wrapper').getBoundingClientRect(),m=document.querySelector('.mapgo');const r=m&&m.getBoundingClientRect();return {t:q.top,r:q.right,b:r&&[r.left,r.top,r.right,r.bottom]}});
 if(!(await R()).b)await p.evaluate(()=>{fk.map.panBy([0,40],{animate:false})});await W(600);for(let i=0;i<4;i++){const r=await R(),m=r.b||[0,8,(ph?352:1000),40];await p.evaluate(d=>{fk.map.panBy(d,{animate:false})},[ph?0:r.r-m[2]+30,r.t-(m[1]+m[3])/2]);await W(700)}
 const st=()=>p.evaluate(()=>{const m=document.querySelector('.mapgo'),g=[...document.querySelectorAll('[data-gh]')].find(x=>/探す/.test(x.textContent));return {b:!!m,cut:m?m.style.clipPath:'',g:g?+g.style.opacity:null,n:document.querySelectorAll('[data-gh]').length}});
 let s=await st();ok('開いている間：重なる所はカードが上',s.b&&/path/.test(s.cut)&&s.n===0,{s,r:await R()});if(SHOT)await p.screenshot({path:`${SHOT}_${T.replace(' ','_')}_0.png`});
 for(const [i,o] of [[1,.7],[2,.35]]){await p.evaluate(o=>{const e=document.querySelector('.leaflet-popup');e.style.transition='none';e.style.opacity=o;fk.map.fire('move')},o);const t0=Date.now();do{await W(60);s=await st()}while(Math.abs((s.g??9)-(1-o))>=.02&&!process.env.PAGE&&Date.now()-t0<3000);if(process.env.V)console.log(T,o,Date.now()-t0+'ms');if(!process.env.PAGE)ok('カードの濃さ '+o+' → ボタンの隠れた所 '+(1-o).toFixed(2),Math.abs(s.g-(1-o))<.02,s);if(SHOT)await p.screenshot({path:`${SHOT}_${T.replace(' ','_')}_${i}.png`})}
 await p.evaluate(()=>{const e=document.querySelector('.leaflet-popup');e.style.transition='';fk.map.closePopup()});await W(900);s=await st();ok('閉じた後：元のボタンだけ',!s.cut&&s.n===0,s);if(SHOT)await p.screenshot({path:`${SHOT}_${T.replace(' ','_')}_3.png`});await c.close()}));
await b.close();console.log(fail?'FAIL '+fail:'ALL PASS');process.exit(fail?1:0)})();
