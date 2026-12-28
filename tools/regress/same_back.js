#!/usr/bin/env node
/* 地図を縮小した時の左上：「戻る」と「〇〇全体を見る」の行き先が同じなら「戻る」だけ、違う時は両方（Alice 12-28）。
   使い方: node tools/regress/same_back.js （SITE=http://localhost:8765/ 、SHOT=画像の置き場。約40秒） */
const {chromium}=require('playwright');const U=process.env.SITE||'http://localhost:8765/',SH=process.env.SHOT;let bad=0;const ok=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)));if(!c)bad=1};
(async()=>{const b=await chromium.launch();
const run=async(w,h,cs)=>{const ph=w<821,T=`${w} ${cs}：`,c=await b.newContext({viewport:{width:w,height:h},isMobile:ph,hasTouch:ph,colorScheme:cs,deviceScaleFactor:SH?2:1,locale:'ja-JP'});await c.route(/script\.google|tile\.openstreetmap/,r=>r.abort());const p=await c.newPage(),W=t=>p.waitForTimeout(t);p.setDefaultTimeout(25000);p.on('pageerror',e=>ok(T+'エラーなし',false,e.message));
try{await p.addInitScript(()=>{for(const k of ['intro','hint','lsbub','locbub','zoom-hint','swipe-hint','thhint'])localStorage.setItem('fukeiin-'+k+'-v1','1')});
const S=()=>p.evaluate(()=>{const v=e=>{e=document.querySelector(e);return e&&e.getClientRects().length?e.textContent.trim():null};return {h:location.hash,up:v('#mapup'),bk:v('#mapback'),ph:v('.phbk,#phbk'),go:v('#mapgo')}});
const to=async k=>{await p.evaluate(k=>{location.hash=k},k);await W(2300)},zo=async(z,ll)=>{await p.evaluate(([z,ll])=>{fk.map.setView(ll,z,{animate:false})},[z,ll]);await W(1300)},shot=async n=>{if(SH)await p.screenshot({path:`${SH}/S_${n}_${w}_${cs}.png`})};
const TH=()=>zo(ph?6.3:7.4,[39,140.4]),JP=()=>zo(ph?4.8:5.6,[37.5,138]);
await p.goto(U);await p.waitForFunction(()=>window.fk&&fk.map._loaded);await W(1500);
await to('region-tohoku');await JP();let s=await S();ok(T+'全国→東北、縮小：「全国を見る」は出ない',!s.up,s);
await to('pref-6');await TH();s=await S();ok(T+'東北→山形、縮小：「戻る」だけ',!s.up&&!s.go&&(ph||s.bk==='戻る'),s);await shot('same');
await JP();s=await S();ok(T+'もっと縮小：「全国を見る」は出る',s.up==='全国を見る',s);
await TH();await p.reload();await p.waitForFunction(()=>window.fk&&fk.map._loaded);await W(2500);await TH();s=await S();ok(T+'再読込しても「戻る」だけ',!s.up,s);
if(!ph){await p.locator('#mapback').click();await W(2300);s=await S();ok(T+'「戻る」で東北へ',s.h==='#region-tohoku',s)}else await p.goBack().then(()=>W(2300));
await to('pref-26');await to('pref-6');await TH();s=await S();ok(T+'京都府→山形、縮小：両方出る',s.up==='東北全体を見る'&&(ph||s.bk==='戻る'),s);await shot('both');
await p.goBack();await W(2300);await p.goBack();await W(2300);await to('pref-6');
await p.evaluate(()=>document.querySelector('[data-mode=motif]').click());await p.fill('#q','山');await p.press('#q','Enter');await W(2000);await TH();s=await S();ok(T+'山形で検索中：両方出る',s.up==='東北全体を見る',s);
await p.goBack();await W(1500);await TH();s=await S();ok(T+'検索をやめると「戻る」だけ',!s.up&&s.h==='#pref-6',s);
}catch(e){ok(T+'最後まで動く',false,String(e).slice(0,200))}await c.close()};
await Promise.all([run(360,640,'light'),run(1440,900,'light'),run(1440,900,'dark')]);await run(360,640,'dark');await b.close();process.exit(bad)})();
